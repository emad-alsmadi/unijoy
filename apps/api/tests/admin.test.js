const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');

describe('Admin & platform endpoints', () => {
  let admin, host, adminToken;

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    admin = await h.createUser({ role: 'admin' });
    host = await h.createUser({ role: 'host' });
    adminToken = h.tokenFor(admin);
  });

  it('GET /health reports the database as connected', async () => {
    const r = await h.call('GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.db, 'connected');
  });

  it('unknown routes return a JSON 404', async () => {
    const r = await h.call('GET', '/definitely-not-a-route');
    assert.equal(r.status, 404);
    assert.match(r.body.message, /Route not found/);
  });

  describe('GET /admin/stats', () => {
    it('computes platform-wide counters', async () => {
      const category = await h.createCategory();
      await h.createHall();
      await h.createUser({ role: 'host', hostStatus: 'pending' });
      await h.createUser();
      const ev = await h.createEvent({ host: host._id, category: category._id, status: 'approved' });
      await h.createEvent({ host: host._id, category: category._id, status: 'pending' });
      await h.col('payments').insertMany([
        { user: h.oid(), event: ev._id, stripeSessionId: 'cs_a', amount: 19.99, status: 'completed' },
        { user: h.oid(), event: ev._id, stripeSessionId: 'cs_b', amount: 10.01, status: 'completed' },
        { user: h.oid(), event: ev._id, stripeSessionId: 'cs_c', amount: 50, status: 'refunded' },
      ]);

      const r = await h.call('GET', '/admin/stats', { token: adminToken });
      assert.equal(r.status, 200);
      assert.deepEqual(r.body.users, { user: 1, host: 2, admin: 1 });
      assert.deepEqual(r.body.hosts, { pending: 1, approved: 1, rejected: 0 });
      assert.equal(r.body.events.approved, 1);
      assert.equal(r.body.events.pending, 1);
      assert.equal(r.body.events.upcomingApproved, 1);
      assert.deepEqual(r.body.revenue, { total: 30, payments: 2 });
      assert.equal(r.body.halls, 1);
      assert.equal(r.body.categories, 1);
      assert.equal(r.body.pendingEvents.length, 1);
      assert.equal(r.body.pendingHosts.length, 1);
    });

    it('is admin-only', async () => {
      assert.equal((await h.call('GET', '/admin/stats', { token: h.tokenFor(host) })).status, 403);
      assert.equal((await h.call('GET', '/admin/stats')).status, 401);
    });
  });

  it('admin approves a pending host; a host cannot', async () => {
    const pending = await h.createUser({ role: 'host', hostStatus: 'pending' });
    const denied = await h.call('PATCH', `/admin/hosts/${pending._id}/status`, { body: { hostStatus: 'approved' }, token: h.tokenFor(host) });
    assert.equal(denied.status, 403);
    const ok = await h.call('PATCH', `/admin/hosts/${pending._id}/status`, { body: { hostStatus: 'approved' }, token: adminToken });
    assert.equal(ok.status, 200);
    assert.equal((await h.col('users').findOne({ _id: pending._id })).hostStatus, 'approved');
  });

  it('halls and categories paginate with perPage', async () => {
    for (let i = 0; i < 3; i++) {
      await h.createHall({ name: `Hall ${i}` });
      await h.createCategory({ name: `Category ${i}` });
    }
    const halls = await h.call('GET', '/halls?page=1&perPage=2');
    assert.equal(halls.body.halls.length, 2);
    assert.equal(halls.body.totalPages, 2);
    const cats = await h.call('GET', '/host-categories?page=2&perPage=2');
    assert.equal(cats.body.categories.length, 1);
    const all = await h.call('GET', '/halls');
    assert.equal(all.body.halls.length, 3);
  });

  it('only admins can create halls', async () => {
    const hall = { name: 'New Hall', location: 'Building 9', capacity: 30 };
    assert.equal((await h.call('POST', '/halls', { body: hall, token: h.tokenFor(host) })).status, 403);
    assert.equal((await h.call('POST', '/halls', { body: hall, token: adminToken })).status, 201);
  });
});
