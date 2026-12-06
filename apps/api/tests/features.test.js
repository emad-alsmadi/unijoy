const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');
const mailer = require('../services/mailer');
const waitlistService = require('../services/waitlistService');
const { sendDueReminders } = require('../jobs/eventReminders');

const mails = async () => {
  await mailer.flush();
  // notification functions load data before queueing: give them a tick, then flush again
  await new Promise((r) => setTimeout(r, 50));
  await mailer.flush();
  return mailer.outbox;
};
const mailsTo = async (email) => (await mails()).filter((m) => m.to === email);
/** Wait for queued emails (e.g. registration confirmations), then empty the outbox. */
const clearMails = async () => {
  await mails();
  mailer.outbox.length = 0;
};
const CODE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

describe('Step 5 features', () => {
  let host, admin, category;

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    mailer.outbox.length = 0;
    host = await h.createUser({ role: 'host', email: 'host@test.local' });
    admin = await h.createUser({ role: 'admin' });
    category = await h.createCategory();
  });

  const register = (ev, user) =>
    h.call('POST', `/users/me/events/${ev._id}/register`, { token: h.tokenFor(user) });
  const status = (ev, user) =>
    h.call('GET', `/users/me/events/${ev._id}/status`, { token: h.tokenFor(user) });

  describe('email notifications', () => {
    it('host approval is emailed to the host', async () => {
      const pending = await h.createUser({ role: 'host', hostStatus: 'pending', email: 'new-host@test.local' });
      const r = await h.call('PATCH', `/admin/hosts/${pending._id}/status`, { body: { hostStatus: 'approved' }, token: h.tokenFor(admin) });
      assert.equal(r.status, 200);
      const sent = await mailsTo('new-host@test.local');
      assert.equal(sent.length, 1);
      assert.match(sent[0].subject, /approved/i);
      assert.match(sent[0].html, /dir="rtl"/); // Arabic block first
    });

    it('event approval (no hall) and rejection are emailed to the host', async () => {
      const ev1 = await h.createEvent({ host: host._id, category: category._id, status: 'pending' });
      const ev2 = await h.createEvent({ host: host._id, category: category._id, status: 'pending' });
      const a = await h.call('PATCH', `/admin/events/${ev1._id}/approve`, { token: h.tokenFor(admin) });
      const r = await h.call('PATCH', `/admin/events/${ev2._id}/reject`, { token: h.tokenFor(admin) });
      assert.equal(a.status, 200);
      assert.equal(r.status, 200);
      const subjects = (await mailsTo('host@test.local')).map((m) => m.subject).join(' | ');
      assert.match(subjects, /is approved/);
      assert.match(subjects, /needs changes/);
    });

    it('registration confirmation carries the ticket code, and user content is escaped', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id, title: '<img src=x onerror=alert(1)>' });
      const user = await h.createUser({ email: 'u@test.local' });
      assert.equal((await register(ev, user)).status, 200);
      const [mail] = await mailsTo('u@test.local');
      assert.ok(mail, 'confirmation email sent');
      const { body } = await status(ev, user);
      assert.ok(mail.html.includes(body.ticket.code));
      assert.ok(!mail.html.includes('<img src=x'), 'HTML from event title must be escaped');
      assert.ok(mail.html.includes('&lt;img'));
    });

    it('deleting an event emails attendees and removes it from their registrations', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id });
      const user = await h.createUser({ email: 'att@test.local' });
      await register(ev, user);
      await clearMails();

      const r = await h.call('DELETE', `/host/events/${ev._id}`, { token: h.tokenFor(host) });
      assert.equal(r.status, 200);
      const sent = await mailsTo('att@test.local');
      assert.equal(sent.length, 1);
      assert.match(sent[0].subject, /cancelled/);
      const u = await h.col('users').findOne({ _id: user._id });
      assert.deepEqual(u.registeredEvents, []);
      assert.equal(await h.col('tickets').countDocuments({ event: ev._id }), 0);
    });

    it('reminders go out once, ~24h before the event', async () => {
      const soon = await h.createEvent({ host: host._id, category: category._id, startDate: new Date(Date.now() + 5 * 3600e3) });
      const later = await h.createEvent({ host: host._id, category: category._id, startDate: new Date(Date.now() + 5 * h.DAY) });
      const user = await h.createUser({ email: 'rem@test.local' });
      await register(soon, user);
      await register(later, user);
      await clearMails();

      assert.equal(await sendDueReminders(), 1);
      assert.equal(await sendDueReminders(), 0, 'no duplicate reminder');
      const sent = await mailsTo('rem@test.local');
      assert.equal(sent.length, 1);
      assert.match(sent[0].subject, /reminder/i);
      assert.ok((await h.col('events').findOne({ _id: soon._id })).reminderSentAt);
    });
  });

  describe('tickets & check-in', () => {
    let ev, user;
    beforeEach(async () => {
      ev = await h.createEvent({ host: host._id, category: category._id, capacity: 5 });
      user = await h.createUser({ name: 'Lina' });
      await register(ev, user);
    });

    const checkIn = (code, who = host) =>
      h.call('POST', `/host/events/${ev._id}/check-in`, { body: { code }, token: h.tokenFor(who) });

    it('registration issues a readable ticket code', async () => {
      const r = await status(ev, user);
      assert.equal(r.status, 200);
      assert.equal(r.body.registered, true);
      assert.match(r.body.ticket.code, CODE);
      assert.equal(r.body.ticket.status, 'valid');
    });

    it('checks in once; a second scan is refused', async () => {
      const { code } = (await status(ev, user)).body.ticket;
      const first = await checkIn(code.toLowerCase().replace(/-/g, ' ')); // tolerant input
      assert.equal(first.status, 200, JSON.stringify(first.body));
      assert.equal(first.body.attendee.name, 'Lina');
      assert.equal(first.body.checkedIn, 1);

      const second = await checkIn(code);
      assert.equal(second.status, 409);
      assert.equal((await status(ev, user)).body.ticket.status, 'checked_in');
    });

    it('only the event host (or an admin) can check in, and only for that event', async () => {
      const { code } = (await status(ev, user)).body.ticket;
      const otherHost = await h.createUser({ role: 'host' });
      assert.equal((await checkIn(code, otherHost)).status, 403);
      assert.equal((await checkIn(code, user)).status, 403);

      const otherEvent = await h.createEvent({ host: host._id, category: category._id });
      const wrong = await h.call('POST', `/host/events/${otherEvent._id}/check-in`, { body: { code }, token: h.tokenFor(host) });
      assert.equal(wrong.status, 404);
      assert.equal((await checkIn(code, admin)).status, 200);
    });

    it('unregistering cancels the ticket', async () => {
      const { code } = (await status(ev, user)).body.ticket;
      await h.call('DELETE', `/users/me/events/${ev._id}/unregister`, { token: h.tokenFor(user) });
      assert.equal((await checkIn(code)).status, 410);
    });

    it('registrations made before tickets existed get one on demand', async () => {
      const legacy = await h.createUser();
      await h.col('events').updateOne({ _id: ev._id }, { $push: { registeredUsers: legacy._id } });
      const r = await status(ev, legacy);
      assert.equal(r.body.registered, true);
      assert.match(r.body.ticket.code, CODE);
    });

    it('attendance counts', async () => {
      const { code } = (await status(ev, user)).body.ticket;
      await checkIn(code);
      const r = await h.call('GET', `/host/events/${ev._id}/attendance`, { token: h.tokenFor(host) });
      assert.deepEqual(r.body, { registered: 1, checkedIn: 1 });
    });
  });

  describe('waitlist', () => {
    it('can only be joined when the event is full', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id, capacity: 2 });
      const user = await h.createUser();
      const r = await h.call('POST', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(user) });
      assert.equal(r.status, 409);
    });

    it('free event: a freed seat goes to the first in line automatically', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id, capacity: 1 });
      const [a, b, c] = await Promise.all([h.createUser(), h.createUser({ email: 'b@test.local' }), h.createUser()]);
      await register(ev, a);

      const full = await register(ev, b);
      assert.equal(full.status, 409);
      assert.match(full.body.message, /waitlist/i);

      const jb = await h.call('POST', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(b) });
      const jc = await h.call('POST', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(c) });
      assert.equal(jb.body.waitlist.position, 1);
      assert.equal(jc.body.waitlist.position, 2);
      const again = await h.call('POST', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(b) });
      assert.equal(again.body.waitlist.position, 1, 'joining twice keeps your place');

      await clearMails();
      const un = await h.call('DELETE', `/users/me/events/${ev._id}/unregister`, { token: h.tokenFor(a) });
      assert.equal(un.status, 200);

      const sb = (await status(ev, b)).body;
      assert.equal(sb.registered, true);
      assert.match(sb.ticket.code, CODE);
      const mailB = await mailsTo('b@test.local');
      assert.equal(mailB.length, 1);
      assert.match(mailB[0].html, /قائمة الانتظار/);

      const sc = (await status(ev, c)).body;
      assert.equal(sc.registered, false);
      assert.equal(sc.waitlist.position, 1);
    });

    it('paid event: the next in line is invited (not charged, not auto-registered)', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id, capacity: 1, price: 25 });
      const a = await h.createUser();
      const b = await h.createUser({ email: 'pb@test.local' });
      await h.col('events').updateOne({ _id: ev._id }, { $push: { registeredUsers: a._id } });
      await h.call('POST', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(b) });

      // a's paid seat is released (e.g. refund processed), then the waitlist runs
      await h.col('events').updateOne({ _id: ev._id }, { $pull: { registeredUsers: a._id } });
      await waitlistService.fillFreedSeats(ev._id);

      const sb = (await status(ev, b)).body;
      assert.equal(sb.registered, false);
      assert.equal(sb.waitlist.status, 'notified');
      const mail = await mailsTo('pb@test.local');
      assert.equal(mail.length, 1);
      assert.match(mail[0].subject, /seat opened/);
    });

    it('a user can leave the waitlist', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id, capacity: 1 });
      const [a, b] = await Promise.all([h.createUser(), h.createUser()]);
      await register(ev, a);
      await h.call('POST', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(b) });
      const r = await h.call('DELETE', `/users/me/events/${ev._id}/waitlist`, { token: h.tokenFor(b) });
      assert.equal(r.status, 200);
      assert.equal((await status(ev, b)).body.waitlist, null);
    });
  });

  describe('search & filters (GET /events)', () => {
    let science, arts;
    beforeEach(async () => {
      science = category;
      arts = await h.createCategory({ name: 'Arts' });
      const d = (days) => new Date(Date.now() + days * h.DAY);
      await h.createEvent({ host: host._id, category: science._id, title: 'Robotics Workshop', location: 'Lab 3', startDate: d(3), price: 0 });
      await h.createEvent({ host: host._id, category: arts._id, title: 'Painting Night', description: 'Bring your own brushes', startDate: d(1), price: 15 });
      await h.createEvent({ host: host._id, category: arts._id, title: 'Jazz Concert', location: 'Main Hall', startDate: d(10), price: 30 });
      await h.createEvent({ host: host._id, category: science._id, title: 'Hidden robotics', status: 'pending', startDate: d(2) });
    });

    const titles = async (qs) => (await h.call('GET', `/events?${qs}`)).body.events.map((e) => e.title);

    it('searches title, description and location, case-insensitively, approved only', async () => {
      assert.deepEqual(await titles('search=ROBOTICS'), ['Robotics Workshop']);
      assert.deepEqual(await titles('search=brushes'), ['Painting Night']);
      assert.deepEqual(await titles('search=main%20hall'), ['Jazz Concert']);
    });

    it('treats regex characters literally', async () => {
      const r = await h.call('GET', '/events?search=(%5B.*');
      assert.equal(r.status, 200);
      assert.equal(r.body.events.length, 0);
    });

    it('filters by category, price and date range; sorts soonest first by default', async () => {
      assert.deepEqual(await titles(`category=${arts._id}`), ['Painting Night', 'Jazz Concert']);
      assert.deepEqual(await titles('price=free'), ['Robotics Workshop']);
      assert.deepEqual(await titles('price=paid&sort=-date'), ['Jazz Concert', 'Painting Night']);
      const to = new Date(Date.now() + 5 * h.DAY).toISOString();
      assert.deepEqual(await titles(`to=${encodeURIComponent(to)}`), ['Painting Night', 'Robotics Workshop']);
    });
  });
});
