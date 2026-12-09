const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers/harness');
const mailer = require('../services/mailer');

// Smallest valid PNG (1x1) and a JPEG header, for upload tests.
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010806000000' +
    '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082',
  'hex'
);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);

const flushMail = async () => {
  await mailer.flush();
  await new Promise((r) => setTimeout(r, 30));
  await mailer.flush();
};

describe('Account management', () => {
  let user, token;

  before(h.start);
  after(h.stop);
  beforeEach(async () => {
    await h.reset();
    mailer.outbox.length = 0;
    user = await h.createUser({ email: 'acc@test.local', name: 'Rana', plainPassword: 'Strong#Pass1' });
    token = h.tokenFor(user);
  });

  const login = (password) => h.call('POST', '/auth/login', { body: { email: 'acc@test.local', password } });

  describe('change password', () => {
    const change = (body, t = token) => h.call('PUT', '/profile/password', { body, token: t });

    it('requires the correct current password (400, not 401: the session stays valid)', async () => {
      const r = await change({ currentPassword: 'Wrong#Pass1', newPassword: 'Brand#New9' });
      assert.equal(r.status, 400);
      assert.equal((await h.call('GET', '/profile', { token })).status, 200);
    });

    it('enforces the strong password rules and refuses the same password', async () => {
      assert.equal((await change({ currentPassword: 'Strong#Pass1', newPassword: 'weak' })).status, 422);
      assert.equal((await change({ currentPassword: 'Strong#Pass1', newPassword: 'Strong#Pass1' })).status, 422);
    });

    it('changes the password, signs out other devices, keeps this one, and emails the owner', async () => {
      const otherDevice = (await login('Strong#Pass1')).body.token;
      const r = await change({ currentPassword: 'Strong#Pass1', newPassword: 'Brand#New9' });
      assert.equal(r.status, 200, JSON.stringify(r.body));
      assert.ok(r.body.token, 'a fresh token for this device');

      assert.equal((await h.call('GET', '/profile', { token: otherDevice })).status, 401);
      assert.equal((await h.call('GET', '/profile', { token: r.body.token })).status, 200);
      assert.equal((await login('Strong#Pass1')).status, 401);
      assert.equal((await login('Brand#New9')).status, 200);

      await flushMail();
      assert.ok(mailer.outbox.some((m) => m.to === 'acc@test.local' && /password was changed/.test(m.subject)));
    });
  });

  describe('profile picture', () => {
    it('stores the picture in our database and serves it only to its owner', async () => {
      const up = await h.upload('PUT', '/profile/avatar', { token, bytes: PNG, filename: 'me.png', type: 'image/png' });
      assert.equal(up.status, 200, JSON.stringify(up.body));
      assert.ok(up.body.avatarUpdatedAt);

      const got = await h.raw('GET', '/profile/avatar', { token });
      assert.equal(got.status, 200);
      assert.equal(got.headers.get('content-type'), 'image/png');
      assert.ok(got.bytes.equals(PNG));
      assert.equal((await h.raw('GET', '/profile/avatar')).status, 401);

      const profile = await h.call('GET', '/profile', { token });
      assert.ok(profile.body.user.avatarUpdatedAt);
    });

    it('checks the real file type, not the declared one', async () => {
      const fake = Buffer.from('<svg onload="alert(1)"></svg>'.padEnd(64, ' '));
      const r = await h.upload('PUT', '/profile/avatar', { token, bytes: fake, filename: 'x.png', type: 'image/png' });
      assert.equal(r.status, 422);
      const ok = await h.upload('PUT', '/profile/avatar', { token, bytes: JPEG, filename: 'x.jpg', type: 'image/jpeg' });
      assert.equal(ok.status, 200);
      assert.equal((await h.raw('GET', '/profile/avatar', { token })).headers.get('content-type'), 'image/jpeg');
    });

    it('rejects pictures over 512 KB and requests without a file', async () => {
      const big = Buffer.concat([PNG.subarray(0, 8), Buffer.alloc(600 * 1024)]);
      assert.equal((await h.upload('PUT', '/profile/avatar', { token, bytes: big, type: 'image/png' })).status, 413);
      assert.equal((await h.call('PUT', '/profile/avatar', { token, body: {} })).status, 422);
    });

    it('can be removed', async () => {
      await h.upload('PUT', '/profile/avatar', { token, bytes: PNG, type: 'image/png' });
      assert.equal((await h.call('DELETE', '/profile/avatar', { token })).status, 200);
      assert.equal((await h.raw('GET', '/profile/avatar', { token })).status, 404);
      assert.equal((await h.call('GET', '/profile', { token })).body.user.avatarUpdatedAt, null);
    });
  });

  it('profile responses never include the password hash, reset token or session version', async () => {
    const r = await h.call('GET', '/profile', { token });
    for (const field of ['password', 'resetToken', 'resetTokenExpiration', 'tokenVersion']) {
      assert.equal(field in r.body.user, false, field);
    }
  });

  describe('delete account', () => {
    const del = (password, t = token) => h.call('DELETE', '/profile', { body: { password }, token: t });

    it('requires the password', async () => {
      assert.equal((await del('Wrong#Pass1')).status, 400);
      assert.equal((await h.call('DELETE', '/profile', { token, body: {} })).status, 422);
    });

    it('is refused while the user has upcoming registrations', async () => {
      const host = await h.createUser({ role: 'host' });
      const cat = await h.createCategory();
      await h.createEvent({ host: host._id, category: cat._id, registeredUsers: [user._id] });
      const r = await del('Strong#Pass1');
      assert.equal(r.status, 409);
      assert.equal(r.body.data.reason, 'UPCOMING_REGISTRATIONS');
    });

    it('is refused for hosts that still own events, and for admins', async () => {
      const host = await h.createUser({ role: 'host', email: 'h@test.local', plainPassword: 'Strong#Pass1' });
      const cat = await h.createCategory();
      await h.createEvent({ host: host._id, category: cat._id, status: 'pending' });
      const r = await del('Strong#Pass1', h.tokenFor(host));
      assert.equal(r.status, 409);
      assert.equal(r.body.data.reason, 'HOST_HAS_EVENTS');

      const admin = await h.createUser({ role: 'admin', email: 'a@test.local', plainPassword: 'Strong#Pass1' });
      assert.equal((await del('Strong#Pass1', h.tokenFor(admin))).status, 403);
    });

    it('deletes personal data, keeps payment records, ends sessions and confirms by email', async () => {
      const host = await h.createUser({ role: 'host' });
      const cat = await h.createCategory();
      const past = await h.createEvent({
        host: host._id,
        category: cat._id,
        startDate: new Date(Date.now() - 10 * h.DAY),
        registeredUsers: [user._id],
        price: 10,
      });
      await h.col('tickets').insertOne({ event: past._id, user: user._id, code: 'ABCD-EFGH-JK23', status: 'checked_in' });
      await h.col('payments').insertOne({ user: user._id, event: past._id, stripeSessionId: 'cs_keep', amount: 10, status: 'completed' });
      await h.upload('PUT', '/profile/avatar', { token, bytes: PNG, type: 'image/png' });

      const r = await del('Strong#Pass1');
      assert.equal(r.status, 200, JSON.stringify(r.body));

      assert.equal(await h.col('users').countDocuments({ _id: user._id }), 0);
      assert.equal(await h.col('avatars').countDocuments({ user: user._id }), 0);
      assert.equal(await h.col('tickets').countDocuments({ user: user._id }), 0);
      assert.deepEqual((await h.col('events').findOne({ _id: past._id })).registeredUsers, []);
      assert.equal(await h.col('payments').countDocuments({ stripeSessionId: 'cs_keep' }), 1, 'financial record kept');

      assert.equal((await h.call('GET', '/profile', { token })).status, 401);
      assert.equal((await login('Strong#Pass1')).status, 401);

      await flushMail();
      assert.ok(mailer.outbox.some((m) => m.to === 'acc@test.local' && /account was deleted/.test(m.subject)));
    });
  });
});
