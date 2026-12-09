/**
 * Self-service account management: change password, profile picture, delete account.
 *
 * Wrong-password answers use 400 (not 401): on authenticated requests the website
 * treats 401 as "your session ended" and signs the user out.
 */
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Event = require('../models/Event');
const Avatar = require('../models/Avatar');
const Ticket = require('../models/Ticket');
const WaitlistEntry = require('../models/WaitlistEntry');
const sessionService = require('./sessionService');
const notificationService = require('./notificationService');

const MAX_AVATAR_BYTES = 512 * 1024; // the website uploads ~256x256 JPEGs (tens of KB)

const httpError = (message, statusCode, data) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (data) error.data = data;
  return error;
};

async function loadWithPassword(userId) {
  const user = await User.findById(userId);
  if (!user) throw httpError('Account not found', 404);
  return user;
}

async function assertPassword(user, password) {
  const ok = typeof password === 'string' && (await bcrypt.compare(password, user.password));
  if (!ok) throw httpError('Current password is incorrect', 400);
}

/**
 * Change the password while signed in. Ends every other session and returns a
 * fresh token so the device that made the change stays signed in.
 */
async function changePassword(userId, currentPassword, newPassword) {
  const user = await loadWithPassword(userId);
  await assertPassword(user, currentPassword);
  if (await bcrypt.compare(newPassword, user.password)) {
    throw httpError('The new password must be different from the current one', 422);
  }

  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = (user.tokenVersion || 0) + 1; // signs out all other devices
  user.resetToken = undefined;
  user.resetTokenExpiration = undefined;
  await user.save();

  notificationService.passwordChanged({ name: user.name, email: user.email });
  return { token: sessionService.signToken(user) };
}

// ---------------------------------------------------------------- profile picture

/** Detect the real image type from the file's first bytes (ignore the client's claim). */
function sniffImageType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

async function setAvatar(userId, file) {
  if (!file || !file.buffer) throw httpError('An image file is required (JPEG, PNG or WebP)', 422);
  if (file.buffer.length > MAX_AVATAR_BYTES) {
    throw httpError('The image is too large (max 512 KB)', 413);
  }
  const contentType = sniffImageType(file.buffer);
  if (!contentType) throw httpError('Unsupported image: use JPEG, PNG or WebP', 422);

  await Avatar.findOneAndUpdate(
    { user: userId },
    { user: userId, data: file.buffer, contentType, size: file.buffer.length },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const avatarUpdatedAt = new Date();
  await User.updateOne({ _id: userId }, { avatarUpdatedAt });
  return { avatarUpdatedAt };
}

async function getAvatar(userId) {
  const avatar = await Avatar.findOne({ user: userId });
  if (!avatar) throw httpError('No profile picture', 404);
  return avatar;
}

async function removeAvatar(userId) {
  await Avatar.deleteOne({ user: userId });
  await User.updateOne({ _id: userId }, { avatarUpdatedAt: null });
}

// ---------------------------------------------------------------- delete account

/**
 * Delete the signed-in user's own account after confirming the password.
 *
 * Refused (409) while it would leave things in a broken state:
 *  - hosts that still own events (delete or hand them over first),
 *  - users with upcoming registrations (cancelling them handles refunds and
 *    releases seats to the waitlist through the normal flow).
 * Admins cannot delete themselves here.
 *
 * Personal data is removed (profile, picture, tickets, waitlist, attendance lists);
 * payment records are kept, without changes, as financial records.
 */
async function deleteAccount(userId, password) {
  const user = await loadWithPassword(userId);
  await assertPassword(user, password);

  if (user.role === 'admin') {
    throw httpError('Admin accounts cannot be deleted from the profile page.', 403);
  }

  if (user.role === 'host') {
    const events = await Event.countDocuments({ host: user._id });
    if (events > 0) {
      throw httpError(
        `You still have ${events} event(s). Delete them before deleting your account.`,
        409,
        { reason: 'HOST_HAS_EVENTS', count: events }
      );
    }
  }

  const upcoming = await Event.countDocuments({
    registeredUsers: user._id,
    endDate: { $gte: new Date() },
  });
  if (upcoming > 0) {
    throw httpError(
      `You are registered for ${upcoming} upcoming event(s). Cancel those registrations first.`,
      409,
      { reason: 'UPCOMING_REGISTRATIONS', count: upcoming }
    );
  }

  await Promise.all([
    Event.updateMany({ registeredUsers: user._id }, { $pull: { registeredUsers: user._id } }),
    Ticket.deleteMany({ user: user._id }),
    WaitlistEntry.deleteMany({ user: user._id }),
    Avatar.deleteOne({ user: user._id }),
  ]);
  await User.deleteOne({ _id: user._id }); // every token now fails with ACCOUNT_NOT_FOUND

  notificationService.accountDeleted({ name: user.name, email: user.email });
}

module.exports = {
  changePassword,
  setAvatar,
  getAvatar,
  removeAvatar,
  deleteAccount,
  sniffImageType,
  MAX_AVATAR_BYTES,
};
