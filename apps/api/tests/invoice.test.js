const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const h = require('./helpers/harness');
const { formatAmount } = require('../services/invoiceService');

describe('Invoices & event report', () => {
  let host, user, category, paidEvent;

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    host = await h.createUser({ role: 'host', name: 'Org Host' });
    user = await h.createUser({ name: 'Lina Haddad', email: 'lina@test.local' });
    category = await h.createCategory();
    paidEvent = await h.createEvent({
      host: host._id,
      category: category._id,
      title: 'ورشة الروبوتات', // Arabic title must survive in the JSON invoice
      price: 19.99,
      registeredUsers: [user._id],
    });
  });

  const pay = (overrides = {}) =>
    h.col('payments').insertOne({
      user: user._id,
      event: paidEvent._id,
      stripeSessionId: `cs_${Math.random().toString(36).slice(2)}`,
      stripePaymentIntentId: 'pi_test_42',
      amount: 19.99,
      status: 'completed',
      createdAt: new Date('2026-12-06T10:00:00Z'),
      ...overrides,
    });

  describe('JSON invoice (printable page)', () => {
    it('shows the real amount in dollars (no division by 100)', async () => {
      await pay();
      const r = await h.call('GET', `/users/me/events/${paidEvent._id}/invoice`, { token: h.tokenFor(user) });
      assert.equal(r.status, 200, JSON.stringify(r.body));
      const inv = r.body.invoice;
      assert.equal(inv.total, '19.99');
      assert.equal(inv.lines[0].unitPrice, '19.99');
      assert.equal(inv.status, 'paid');
      assert.equal(inv.currency, 'USD');
      assert.match(inv.invoiceNumber, /^INV-20261206-[0-9A-F]{6}$/);
      assert.equal(inv.customer.name, 'Lina Haddad');
      assert.equal(inv.event.title, 'ورشة الروبوتات');
      assert.equal(inv.event.host, 'Org Host');
      assert.equal(inv.payment.reference, 'pi_test_42');
    });

    it('marks refunded payments', async () => {
      await pay({ status: 'refunded' });
      const r = await h.call('GET', `/users/me/events/${paidEvent._id}/invoice`, { token: h.tokenFor(user) });
      assert.equal(r.status, 200);
      assert.equal(r.body.invoice.status, 'refunded');
    });

    it('has no invoice for free events, unpaid registrations or other users', async () => {
      const free = await h.createEvent({ host: host._id, category: category._id, price: 0 });
      assert.equal((await h.call('GET', `/users/me/events/${free._id}/invoice`, { token: h.tokenFor(user) })).status, 400);

      await pay({ status: 'pending' });
      assert.equal((await h.call('GET', `/users/me/events/${paidEvent._id}/invoice`, { token: h.tokenFor(user) })).status, 404);

      await pay();
      const other = await h.createUser();
      assert.equal((await h.call('GET', `/users/me/events/${paidEvent._id}/invoice`, { token: h.tokenFor(other) })).status, 404);
      assert.equal((await h.call('GET', `/users/me/events/${paidEvent._id}/invoice`, { token: h.tokenFor(host) })).status, 403);
    });
  });

  describe('PDF invoice', () => {
    it('is a complete PDF built in memory (nothing written to disk)', async () => {
      await pay();
      const r = await h.raw('GET', `/events/${paidEvent._id}/invoice`, { token: h.tokenFor(user) });
      assert.equal(r.status, 200);
      assert.equal(r.headers.get('content-type'), 'application/pdf');
      assert.equal(Number(r.headers.get('content-length')), r.bytes.length);
      assert.match(r.headers.get('content-disposition'), /INV-20261206-[0-9A-F]{6}\.pdf/);
      assert.equal(r.bytes.subarray(0, 5).toString(), '%PDF-');
      assert.match(r.bytes.subarray(-8).toString(), /%%EOF\s*$/, 'document is complete, not truncated');
      assert.equal(fs.existsSync(path.join(process.cwd(), 'data', 'invoices')), false);
    });

    it('requires a completed or refunded payment', async () => {
      const r = await h.raw('GET', `/events/${paidEvent._id}/invoice`, { token: h.tokenFor(user) });
      assert.equal(r.status, 404);
    });
  });

  describe('host event report', () => {
    it('downloads a complete PDF, even for an event without a category', async () => {
      await h.col('events').updateOne({ _id: paidEvent._id }, { $unset: { category: 1 } });
      await pay();
      const r = await h.raw('GET', `/reports/event/${paidEvent._id}`, { token: h.tokenFor(host) });
      assert.equal(r.status, 200);
      assert.equal(r.bytes.subarray(0, 5).toString(), '%PDF-');
    });

    it('is only for the event host or an admin', async () => {
      const r = await h.raw('GET', `/reports/event/${paidEvent._id}`, { token: h.tokenFor(user) });
      assert.equal(r.status, 403);
    });
  });

  it('formatAmount keeps dollars (regression: amounts were divided by 100)', () => {
    assert.equal(formatAmount(19.99), '19.99');
    assert.equal(formatAmount(30), '30.00');
    assert.equal(formatAmount(500), '500.00');
    assert.equal(formatAmount(0.1 + 0.2), '0.30');
  });
});
