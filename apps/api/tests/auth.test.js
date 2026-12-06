const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');
const logger = require('../utils/loggers/winston');

describe('Auth: sign-up, login, password reset', () => {
  before(h.start);
  after(h.stop);
  beforeEach(h.reset);

  describe('POST /auth/signup', () => {
    it('accepts an Arabic name with a strong password', async () => {
      const r = await h.call('POST', '/auth/signup', {
        body: { name: 'عماد الصمادي', email: 'emad@test.local', password: 'Strong#Pass1', role: 'user' },
      });
      assert.equal(r.status, 201, JSON.stringify(r.body));
    });

    it('rejects a weak password and explains why', async () => {
      const r = await h.call('POST', '/auth/signup', {
        body: { name: 'Weak User', email: 'weak@test.local', password: 'password', role: 'user' },
      });
      assert.equal(r.status, 422);
      assert.ok(Array.isArray(r.body.data) && r.body.data.length > 0);
    });

    it('never creates an admin through public sign-up', async () => {
      const r = await h.call('POST', '/auth/signup', {
        body: { name: 'Mallory', email: 'm@test.local', password: 'Strong#Pass1', role: 'admin' },
      });
      assert.equal(r.status, 422);
      assert.equal(await h.col('users').countDocuments({ role: 'admin' }), 0);
    });

    it('rejects markup in the name', async () => {
      const r = await h.call('POST', '/auth/signup', {
        body: { name: '<script>x</script>', email: 'x@test.local', password: 'Strong#Pass1', role: 'user' },
      });
      assert.equal(r.status, 422);
    });

    it('rejects a duplicate email', async () => {
      await h.createUser({ email: 'dup@test.local' });
      const r = await h.call('POST', '/auth/signup', {
        body: { name: 'Dup User', email: 'dup@test.local', password: 'Strong#Pass1', role: 'user' },
      });
      assert.equal(r.status, 422);
    });

    it('requires a valid host category id for hosts', async () => {
      const r = await h.call('POST', '/auth/signup', {
        body: { name: 'Org', email: 'org@test.local', password: 'Strong#Pass1', role: 'host', hostCategory: 'company', profileInfo: 'We run events' },
      });
      assert.equal(r.status, 422);
    });
  });

  describe('POST /auth/login', () => {
    it('logs in with a password containing special characters', async () => {
      await h.createUser({ email: 'a@test.local', plainPassword: 'Strong#Pass1' });
      const r = await h.call('POST', '/auth/login', { body: { email: 'a@test.local', password: 'Strong#Pass1' } });
      assert.equal(r.status, 200);
      assert.ok(r.body.token);
      assert.equal(r.body.role, 'user');
    });

    it('still accepts legacy short alphanumeric passwords', async () => {
      await h.createUser({ email: 'legacy@test.local', plainPassword: 'abc123' });
      const r = await h.call('POST', '/auth/login', { body: { email: 'legacy@test.local', password: 'abc123' } });
      assert.equal(r.status, 200);
    });

    it('gives the same answer for a wrong password and an unknown email', async () => {
      await h.createUser({ email: 'b@test.local' });
      const wrong = await h.call('POST', '/auth/login', { body: { email: 'b@test.local', password: 'Nope#1234' } });
      const unknown = await h.call('POST', '/auth/login', { body: { email: 'nobody@test.local', password: 'Nope#1234' } });
      assert.equal(wrong.status, 401);
      assert.equal(unknown.status, 401);
      assert.equal(wrong.body.message, unknown.body.message);
    });

    it('blocks a pending host only after the password is verified', async () => {
      await h.createUser({ email: 'host@test.local', role: 'host', hostStatus: 'pending' });
      const bad = await h.call('POST', '/auth/login', { body: { email: 'host@test.local', password: 'Wrong#123' } });
      const good = await h.call('POST', '/auth/login', { body: { email: 'host@test.local', password: 'Strong#Pass1' } });
      assert.equal(bad.status, 401);
      assert.equal(good.status, 403);
    });
  });

  describe('password reset', () => {
    // In non-production without SendGrid the controller logs the reset link; capture it.
    let logged = [];
    const originalWarn = logger.warn.bind(logger);
    before(() => {
      logger.warn = (msg, ...rest) => {
        logged.push(String(msg));
        return originalWarn(msg, ...rest);
      };
    });
    after(() => {
      logger.warn = originalWarn;
    });
    beforeEach(() => {
      logged = [];
    });

    const requestToken = async (email) => {
      const r = await h.call('POST', '/auth/reset-password', { body: { email } });
      assert.equal(r.status, 200);
      const match = logged.join('\n').match(/\/auth\/new-password\?token=([a-f0-9]{64})/);
      return { response: r, token: match && match[1] };
    };

    it('answers identically for known and unknown emails', async () => {
      await h.createUser({ email: 'c@test.local' });
      const known = await h.call('POST', '/auth/reset-password', { body: { email: 'c@test.local' } });
      const unknown = await h.call('POST', '/auth/reset-password', { body: { email: 'ghost@test.local' } });
      assert.equal(known.status, 200);
      assert.equal(unknown.status, 200);
      assert.equal(known.body.message, unknown.body.message);
    });

    it('stores only a hash of the token and completes the full flow', async () => {
      await h.createUser({ email: 'd@test.local' });
      const { token } = await requestToken('d@test.local');
      assert.ok(token, 'reset link should point to /auth/new-password?token=');

      const stored = await h.col('users').findOne({ email: 'd@test.local' });
      assert.ok(stored.resetToken);
      assert.notEqual(stored.resetToken, token);

      const weak = await h.call('POST', '/auth/new-password', { body: { token, password: 'weakpass' } });
      assert.equal(weak.status, 422);

      const ok = await h.call('POST', '/auth/new-password', { body: { token, password: 'Brand#New9' } });
      assert.equal(ok.status, 200);

      const login = await h.call('POST', '/auth/login', { body: { email: 'd@test.local', password: 'Brand#New9' } });
      assert.equal(login.status, 200);

      const reuse = await h.call('POST', '/auth/new-password', { body: { token, password: 'Another#New9' } });
      assert.equal(reuse.status, 400);
    });

    it('rejects an expired token', async () => {
      await h.createUser({ email: 'e@test.local' });
      const { token } = await requestToken('e@test.local');
      await h.col('users').updateOne({ email: 'e@test.local' }, { $set: { resetTokenExpiration: new Date(Date.now() - 1000) } });
      const r = await h.call('POST', '/auth/new-password', { body: { token, password: 'Brand#New9' } });
      assert.equal(r.status, 400);
    });
  });
});
