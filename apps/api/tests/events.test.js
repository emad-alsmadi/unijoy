const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');

describe('Events: public listing, host management, admin approval', () => {
  let host, otherHost, admin, category, hallA, hallB;
  const t0 = Date.now() + 10 * h.DAY;
  const iso = (ms) => new Date(ms).toISOString();

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    host = await h.createUser({ role: 'host' });
    otherHost = await h.createUser({ role: 'host' });
    admin = await h.createUser({ role: 'admin' });
    category = await h.createCategory();
    hallA = await h.createHall({ name: 'Hall A', capacity: 100 });
    hallB = await h.createHall({ name: 'Hall B', capacity: 50 });
  });

  const body = (over = {}) => ({
    title: 'Updated title',
    description: 'Updated description text',
    date: iso(t0),
    time: '11:00',
    startDate: iso(t0),
    endDate: iso(t0 + 3600e3),
    capacity: '40',
    location: 'Campus',
    category: String(category._id),
    ...over,
  });

  it('public listing shows approved events only, with pagination info', async () => {
    await h.createEvent({ host: host._id, category: category._id, status: 'approved' });
    await h.createEvent({ host: host._id, category: category._id, status: 'pending' });
    await h.createEvent({ host: host._id, category: category._id, status: 'rejected' });
    const r = await h.call('GET', '/events?page=1&perPage=10');
    assert.equal(r.status, 200);
    assert.equal(r.body.events.length, 1);
    assert.equal(r.body.totalItems, 1);
    assert.equal(r.body.totalPages, 1);
  });

  it('a host creates an event that waits for approval; a user cannot', async () => {
    const ok = await h.call('POST', '/host/events', { body: body({ title: 'New event' }), token: h.tokenFor(host) });
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
    assert.equal(ok.body.event.status, 'pending');

    const user = await h.createUser();
    const denied = await h.call('POST', '/host/events', { body: body({ title: 'User event' }), token: h.tokenFor(user) });
    assert.equal(denied.status, 403);
  });

  it('host and admin can open a pending event for editing', async () => {
    const ev = await h.createEvent({ host: host._id, category: category._id, status: 'pending' });
    assert.equal((await h.call('GET', `/host/events/${ev._id}`, { token: h.tokenFor(host) })).status, 200);
    assert.equal((await h.call('GET', `/admin/events/${ev._id}`, { token: h.tokenFor(admin) })).status, 200);
    assert.equal((await h.call('GET', `/host/events/${ev._id}`, { token: h.tokenFor(otherHost) })).status, 403);
  });

  it('updates dates, and only the owner (or an admin) may edit', async () => {
    const ev = await h.createEvent({ host: host._id, category: category._id, status: 'pending' });
    const newStart = t0 + h.DAY;
    const r = await h.call('PUT', `/host/events/${ev._id}`, {
      body: body({ startDate: iso(newStart), endDate: iso(newStart + 7200e3) }),
      token: h.tokenFor(host),
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(new Date(r.body.event.startDate).getTime(), newStart);

    const denied = await h.call('PUT', `/host/events/${ev._id}`, { body: body(), token: h.tokenFor(otherHost) });
    assert.equal(denied.status, 403);
  });

  it('refuses to move an event into an already-booked hall slot', async () => {
    const booked = await h.createEvent({ host: otherHost._id, category: category._id, hall: hallB._id, startDate: new Date(t0 + 5 * h.DAY) });
    await h.col('hallreservations').insertOne({ hall: hallB._id, event: booked._id, startDate: booked.startDate, endDate: booked.endDate, status: 'reserved' });
    const ev = await h.createEvent({ host: host._id, category: category._id, status: 'pending' });

    const r = await h.call('PUT', `/host/events/${ev._id}`, {
      body: body({ hall: String(hallB._id), startDate: iso(t0 + 5 * h.DAY), endDate: iso(t0 + 5 * h.DAY + 1800e3) }),
      token: h.tokenFor(host),
    });
    assert.equal(r.status, 409);
  });

  it('refuses capacity below the number of registered users', async () => {
    const ev = await h.createEvent({ host: host._id, category: category._id, registeredUsers: [h.oid(), h.oid(), h.oid()] });
    const r = await h.call('PUT', `/host/events/${ev._id}`, { body: body({ capacity: '2' }), token: h.tokenFor(host) });
    assert.equal(r.status, 422);
  });

  it('approved event: text edits keep it approved; a new hall sends it back for review and frees the old hall', async () => {
    const ev = await h.createEvent({ host: host._id, category: category._id, hall: hallA._id, startDate: new Date(t0) });
    await h.col('hallreservations').insertOne({ hall: hallA._id, event: ev._id, startDate: ev.startDate, endDate: ev.endDate, status: 'reserved' });
    await h.col('halls').updateOne({ _id: hallA._id }, { $set: { status: 'reserved' } });
    const sameSchedule = { startDate: iso(ev.startDate.getTime()), endDate: iso(ev.endDate.getTime()) };

    const textOnly = await h.call('PUT', `/host/events/${ev._id}`, { body: body({ ...sameSchedule, title: 'Only the title' }), token: h.tokenFor(host) });
    assert.equal(textOnly.status, 200);
    assert.equal(textOnly.body.event.status, 'approved');

    const moved = await h.call('PUT', `/host/events/${ev._id}`, { body: body({ ...sameSchedule, hall: String(hallB._id) }), token: h.tokenFor(host) });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.event.status, 'pending');
    assert.equal(await h.col('hallreservations').countDocuments({ event: ev._id }), 0);
    assert.equal((await h.col('halls').findOne({ _id: hallA._id })).status, 'available');
  });

  it('admin approval reserves the hall; a host cannot approve', async () => {
    const ev = await h.createEvent({ host: host._id, category: category._id, status: 'pending', hall: hallA._id, capacity: 20 });
    const denied = await h.call('PATCH', `/admin/events/${ev._id}/approve`, { token: h.tokenFor(host) });
    assert.equal(denied.status, 403);

    const ok = await h.call('PATCH', `/admin/events/${ev._id}/approve`, { token: h.tokenFor(admin) });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.equal((await h.col('events').findOne({ _id: ev._id })).status, 'approved');
    assert.equal(await h.col('hallreservations').countDocuments({ event: ev._id, status: 'reserved' }), 1);
  });

  it('the old wrong path PUT /events/:id does not exist', async () => {
    const ev = await h.createEvent({ host: host._id, category: category._id });
    const r = await h.call('PUT', `/events/${ev._id}`, { body: body(), token: h.tokenFor(host) });
    assert.equal(r.status, 404);
  });
});
