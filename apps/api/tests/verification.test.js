const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');
const mailer = require('../services/mailer');

const flushMail = async () => {
  await mailer.flush();
  await new Promise((r) => setTimeout(r, 30));
  await mailer.flush();
};
/** The latest verification token emailed to `email` (from the outbox). */
const tokenSentTo = async (email) => {
  await flushMail();
  const mails = mailer.outbox.filter((m) => m.to === email && /confirm your email/i.test(m.subject));
  const m = mails.length && /verify-email\?token=([a-f0-9]{64})/.exec(mails[mails.length - 1].html);
  return m ? m[1] : null;
};

describe('Email verification', () => {
  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    mailer.outbox.length = 0;
  });

  const signup = (email = 'new@test.local') =>
    h.call('POST', '/auth/signup', {
      body: { name: 'New Person', email, password: 'Strong#Pass1', role: 'user' },
    });
  const login = (email = 'new@test.local', password = 'Strong#Pass1') =>
    h.call('POST', '/auth/login', { body: { email, password } });
  const verify = (token) => h.call('POST', '/auth/verify-email', { body: { token } });

  it('sign-up sends a verification link; login waits for it (after the password check)', async () => {
    const r = await signup();
    assert.equal(r.status, 201);
    assert.equal(r.body.emailVerificationRequired, true);
    const token = await tokenSentTo('new@test.local');
    assert.ok(token, 'verification email with link');

    const stored = await h.col('users').findOne({ email: 'new@test.local' });
    assert.equal(stored.emailVerified, false);
    assert.notEqual(stored.emailVerificationToken, token, 'only a hash is stored');

    const blocked = await login();
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.error, 'EMAIL_NOT_VERIFIED');
    // A wrong password must not reveal the verification state.
    const wrong = await login('new@test.local', 'Wrong#Pass1');
    assert.equal(wrong.status, 401);

    const ok = await verify(token);
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.equal((await login()).status, 200);
    assert.equal((await verify(token)).status, 400, 'links work once');
  });

  it('expired or forged links are refused', async () => {
    await signup();
    const token = await tokenSentTo('new@test.local');
    await h.col('users').updateOne({ email: 'new@test.local' }, { $set: { emailVerificationExpires: new Date(Date.now() - 1000) } });
    assert.equal((await verify(token)).status, 400);
    assert.equal((await verify('f'.repeat(64))).status, 400);
    assert.equal((await verify('not-a-token')).status, 422);
  });

  it('accounts created before verification existed are not locked out', async () => {
    await h.createUser({ email: 'old@test.local' }); // no emailVerified field
    assert.equal((await login('old@test.local')).status, 200);
  });

  it('resend: same answer for any email, new link for unverified accounts, with a cooldown', async () => {
    await signup();
    const first = await tokenSentTo('new@test.local');

    const unknown = await h.call('POST', '/auth/resend-verification', { body: { email: 'ghost@test.local' } });
    const known = await h.call('POST', '/auth/resend-verification', { body: { email: 'new@test.local' } });
    assert.equal(unknown.status, 200);
    assert.equal(known.status, 200);
    assert.equal(unknown.body.message, known.body.message);
    assert.equal(await tokenSentTo('new@test.local'), first, 'within the cooldown no new email is sent');

    await h.col('users').updateOne({ email: 'new@test.local' }, { $set: { emailVerificationSentAt: new Date(Date.now() - 120000) } });
    await h.call('POST', '/auth/resend-verification', { body: { email: 'new@test.local' } });
    const second = await tokenSentTo('new@test.local');
    assert.ok(second && second !== first, 'a fresh link after the cooldown');
    assert.equal((await verify(first)).status, 400, 'the older link no longer works');
    assert.equal((await verify(second)).status, 200);
  });

  it('verified accounts get no new link', async () => {
    await h.createUser({ email: 'done@test.local', emailVerified: true });
    await h.call('POST', '/auth/resend-verification', { body: { email: 'done@test.local' } });
    assert.equal(await tokenSentTo('done@test.local'), null);
  });

  describe('changing the email in the profile', () => {
    let user, token;
    beforeEach(async () => {
      user = await h.createUser({ email: 'me@test.local', name: 'Me', plainPassword: 'Strong#Pass1' });
      token = h.tokenFor(user);
    });
    const update = (body) => h.call('PUT', '/profile', { token, body: { name: 'Me', ...body } });

    it('requires the current password', async () => {
      assert.equal((await update({ email: 'other@test.local' })).status, 400);
      assert.equal((await update({ email: 'other@test.local', currentPassword: 'Wrong#Pass1' })).status, 400);
      assert.equal((await h.col('users').findOne({ _id: user._id })).email, 'me@test.local');
    });

    it('refuses an address that is already in use', async () => {
      await h.createUser({ email: 'taken@test.local' });
      assert.equal((await update({ email: 'taken@test.local', currentPassword: 'Strong#Pass1' })).status, 409);
    });

    it('verifies the new address before the next sign-in', async () => {
      const r = await update({ email: 'fresh@test.local', currentPassword: 'Strong#Pass1' });
      assert.equal(r.status, 200, JSON.stringify(r.body));
      assert.equal(r.body.emailVerificationRequired, true);
      assert.equal('emailVerificationToken' in r.body.user, false, 'token hash never returned');

      const link = await tokenSentTo('fresh@test.local');
      assert.ok(link, 'link sent to the NEW address');
      assert.equal((await login('fresh@test.local')).body.error, 'EMAIL_NOT_VERIFIED');
      await verify(link);
      assert.equal((await login('fresh@test.local')).status, 200);
    });

    it('saving the profile with the same email needs no password', async () => {
      const r = await update({ email: 'me@test.local' });
      assert.equal(r.status, 200);
      assert.equal(r.body.emailVerificationRequired, false);
    });
  });
});
