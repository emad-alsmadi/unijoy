const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');
const paymentService = require('../services/paymentService');

describe('Registration & payments', () => {
  let host, category, user, userToken;

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    host = await h.createUser({ role: 'host' });
    category = await h.createCategory();
    user = await h.createUser();
    userToken = h.tokenFor(user);
  });

  const registered = async (eventId) =>
    (await h.col('events').findOne({ _id: eventId })).registeredUsers.map(String);

  describe('free events', () => {
    it('registers, then rejects a duplicate', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id });
      const r1 = await h.call('POST', `/users/me/events/${ev._id}/register`, { token: userToken });
      const r2 = await h.call('POST', `/users/me/events/${ev._id}/register`, { token: userToken });
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 409);
      assert.deepEqual(await registered(ev._id), [String(user._id)]);
      const u = await h.col('users').findOne({ _id: user._id });
      assert.deepEqual(u.registeredEvents.map(String), [String(ev._id)]);
    });

    it('never overbooks under concurrent registrations', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id, capacity: 1 });
      const racers = await Promise.all(Array.from({ length: 8 }, () => h.createUser()));
      const results = await Promise.all(
        racers.map((u) => h.call('POST', `/users/me/events/${ev._id}/register`, { token: h.tokenFor(u) }))
      );
      assert.equal(results.filter((r) => r.status === 200).length, 1);
      assert.equal((await registered(ev._id)).length, 1);
    });

    it('lets a user unregister', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id });
      await h.call('POST', `/users/me/events/${ev._id}/register`, { token: userToken });
      const r = await h.call('DELETE', `/users/me/events/${ev._id}/unregister`, { token: userToken });
      assert.equal(r.status, 200);
      assert.deepEqual(await registered(ev._id), []);
    });

    it('only users (not hosts) can register', async () => {
      const ev = await h.createEvent({ host: host._id, category: category._id });
      const r = await h.call('POST', `/users/me/events/${ev._id}/register`, { token: h.tokenFor(host) });
      assert.equal(r.status, 403);
    });
  });

  describe('paid events', () => {
    let ev, sessions, originalRetrieve;

    beforeEach(async () => {
      ev = await h.createEvent({ host: host._id, category: category._id, price: 19.99 });
      // A pending payment as created by registerForEvent when Stripe Checkout starts.
      await h.col('payments').insertOne({
        user: user._id, event: ev._id, stripeSessionId: 'cs_test_paid', amount: 19.99, status: 'pending', createdAt: new Date(),
      });
      const session = (over) => ({
        id: 'cs_test_paid',
        payment_status: 'paid',
        amount_total: 1999,
        payment_intent: 'pi_test_123',
        metadata: { userId: String(user._id), eventId: String(ev._id) },
        ...over,
      });
      sessions = {
        cs_test_paid: session(),
        cs_test_unpaid: session({ id: 'cs_test_paid', payment_status: 'unpaid' }),
        cs_test_other: session({ metadata: { userId: String(h.oid()), eventId: String(ev._id) } }),
        cs_test_cheap: session({ amount_total: 100 }),
      };
      // Simulate Stripe: the controller only trusts what this returns.
      originalRetrieve = paymentService.retrieveCheckoutSession;
      paymentService.retrieveCheckoutSession = async (id) => {
        if (!sessions[id]) {
          const err = new Error(`No such checkout.session: ${id}`);
          err.type = 'StripeInvalidRequestError';
          throw err;
        }
        return sessions[id];
      };
    });
    afterEach(() => {
      paymentService.retrieveCheckoutSession = originalRetrieve;
    });

    const confirm = (body, token = userToken) =>
      h.call('POST', `/users/me/events/${ev._id}/confirm`, { body, token });

    it('starting checkout without Stripe configured fails cleanly and registers nobody', async () => {
      const r = await h.call('POST', `/users/me/events/${ev._id}/register`, { token: userToken });
      assert.equal(r.status, 503);
      assert.deepEqual(await registered(ev._id), []);
    });

    it('rejects the old exploit (paymentIntentId instead of a session)', async () => {
      const r = await confirm({ paymentIntentId: String(ev._id) });
      assert.equal(r.status, 422);
      assert.deepEqual(await registered(ev._id), []);
    });

    it('rejects an unpaid session', async () => {
      const r = await confirm({ sessionId: 'cs_test_unpaid' });
      assert.equal(r.status, 402);
      assert.deepEqual(await registered(ev._id), []);
    });

    it("rejects someone else's session", async () => {
      const r = await confirm({ sessionId: 'cs_test_other' });
      assert.equal(r.status, 403);
      assert.deepEqual(await registered(ev._id), []);
    });

    it('rejects a session Stripe does not know', async () => {
      const r = await confirm({ sessionId: 'cs_test_fake' });
      assert.equal(r.status, 400);
    });

    it('rejects a paid amount that does not match the price', async () => {
      const r = await confirm({ sessionId: 'cs_test_cheap' });
      assert.equal(r.status, 400);
      assert.deepEqual(await registered(ev._id), []);
      const p = await h.col('payments').findOne({ stripeSessionId: 'cs_test_paid' });
      assert.equal(p.status, 'pending');
    });

    it('registers after a verified payment, idempotently', async () => {
      const r1 = await confirm({ sessionId: 'cs_test_paid' });
      assert.equal(r1.status, 200, JSON.stringify(r1.body));
      assert.equal(r1.body.status, 'registered');

      const p = await h.col('payments').findOne({ stripeSessionId: 'cs_test_paid' });
      assert.equal(p.status, 'completed');
      assert.equal(p.stripePaymentIntentId, 'pi_test_123');
      assert.deepEqual(await registered(ev._id), [String(user._id)]);

      const r2 = await confirm({ sessionId: 'cs_test_paid' });
      assert.equal(r2.status, 200);
      assert.equal(r2.body.status, 'already');
      assert.equal((await registered(ev._id)).length, 1);
    });

    it('webhook and confirm racing on the same session register once', async () => {
      const results = await Promise.all([
        paymentService.fulfillCheckoutSession(sessions.cs_test_paid),
        paymentService.fulfillCheckoutSession(sessions.cs_test_paid),
        paymentService.fulfillCheckoutSession(sessions.cs_test_paid),
      ]);
      assert.equal(results.filter((x) => x.status === 'registered').length, 1);
      assert.equal((await registered(ev._id)).length, 1);
    });

    it('unsigned webhook calls are refused', async () => {
      const r = await h.call('POST', '/webhook', { body: { type: 'checkout.session.completed', data: { object: sessions.cs_test_paid } } });
      assert.ok([400, 503].includes(r.status));
      assert.deepEqual(await registered(ev._id), []);
    });
  });
});
