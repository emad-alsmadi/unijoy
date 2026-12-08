const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const h = require('./helpers/harness');
const logger = require('../utils/loggers/winston');

describe('Sessions: logout & token revocation', () => {
  let user;

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    user = await h.createUser({ email: 'sam@test.local', plainPassword: 'Strong#Pass1' });
  });

  const login = async (email = 'sam@test.local', password = 'Strong#Pass1') => {
    const r = await h.call('POST', '/auth/login', { body: { email, password } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return r.body.token;
  };
  const profile = (token) => h.call('GET', '/profile', { token });

  it('tokens carry a unique id and the session version', async () => {
    const decoded = jwt.decode(await login());
    assert.ok(decoded.jti, 'jti');
    assert.equal(decoded.tv, 0);
  });

  it('logout ends this session only; other devices stay signed in', async () => {
    const phone = await login();
    const laptop = await login();
    assert.equal((await profile(phone)).status, 200);

    const out = await h.call('POST', '/auth/logout', { token: phone });
    assert.equal(out.status, 200);

    const after = await profile(phone);
    assert.equal(after.status, 401);
    assert.equal(after.body.error, 'TOKEN_REVOKED');
    assert.equal((await profile(laptop)).status, 200, 'the other device is unaffected');
  });

  it('logout is idempotent-safe and needs a valid session', async () => {
    const token = await login();
    await h.call('POST', '/auth/logout', { token });
    assert.equal((await h.call('POST', '/auth/logout', { token })).status, 401);
    assert.equal((await h.call('POST', '/auth/logout')).status, 401);
  });

  it('log out everywhere ends every session; a new login works', async () => {
    const a = await login();
    const b = await login();
    assert.equal((await h.call('POST', '/auth/logout-all', { token: a })).status, 200);
    assert.equal((await profile(a)).status, 401);
    assert.equal((await profile(b)).status, 401);

    const fresh = await login();
    assert.equal(jwt.decode(fresh).tv, 1);
    assert.equal((await profile(fresh)).status, 200);
  });

  it('a password reset ends existing sessions', async () => {
    const stolen = await login();

    const logged = [];
    const originalWarn = logger.warn.bind(logger);
    logger.warn = (msg, ...rest) => {
      logged.push(String(msg));
      return originalWarn(msg, ...rest);
    };
    try {
      await h.call('POST', '/auth/reset-password', { body: { email: 'sam@test.local' } });
    } finally {
      logger.warn = originalWarn;
    }
    const resetToken = logged.join('\n').match(/new-password\?token=([a-f0-9]{64})/)[1];
    assert.equal(
      (await h.call('POST', '/auth/new-password', { body: { token: resetToken, password: 'Brand#New9' } })).status,
      200
    );

    assert.equal((await profile(stolen)).status, 401);
    assert.equal((await profile(await login('sam@test.local', 'Brand#New9'))).status, 200);
  });

  it('tokens of deleted accounts stop working immediately', async () => {
    const token = await login();
    await h.col('users').deleteOne({ _id: user._id });
    const r = await profile(token);
    assert.equal(r.status, 401);
    assert.equal(r.body.error, 'ACCOUNT_NOT_FOUND');
  });

  it('the role comes from the database, not from the token', async () => {
    // A token claiming "admin" for a regular user (e.g. issued before a role change).
    const token = jwt.sign({ userId: String(user._id), role: 'admin', tv: 0 }, process.env.JWT_SECRET);
    assert.equal((await h.call('GET', '/admin/stats', { token })).status, 403);
  });

  it('withdrawing a host approval ends the host sessions', async () => {
    const host = await h.createUser({ role: 'host', hostStatus: 'approved', email: 'host@test.local' });
    const admin = await h.createUser({ role: 'admin' });
    const hostToken = await login('host@test.local');
    assert.equal((await h.call('GET', '/host/events', { token: hostToken })).status, 200);

    const r = await h.call('PATCH', `/admin/hosts/${host._id}/status`, {
      body: { hostStatus: 'rejected' },
      token: h.tokenFor(admin),
    });
    assert.equal(r.status, 200);
    assert.equal((await h.call('GET', '/host/events', { token: hostToken })).status, 401);
  });

  it('pre-existing tokens (no jti / version) keep working until "log out everywhere"', async () => {
    const legacy = jwt.sign({ userId: String(user._id), role: 'user', email: user.email }, process.env.JWT_SECRET, {
      expiresIn: '1d',
    });
    assert.equal((await profile(legacy)).status, 200);
    // Logging out a legacy token cannot target it alone, so it ends all sessions.
    assert.equal((await h.call('POST', '/auth/logout', { token: legacy })).status, 200);
    assert.equal((await profile(legacy)).status, 401);
  });

  it('expired and tampered tokens are rejected', async () => {
    const expired = jwt.sign({ userId: String(user._id), tv: 0 }, process.env.JWT_SECRET, { expiresIn: -10 });
    const r1 = await profile(expired);
    assert.equal(r1.status, 401);
    assert.equal(r1.body.error, 'TOKEN_EXPIRED');

    const forged = jwt.sign({ userId: String(user._id), tv: 0 }, 'not-the-secret');
    assert.equal((await profile(forged)).status, 401);
  });
});
