/**
 * Email verification.
 *
 *  - New accounts start unverified; the emailed link carries a random token whose
 *    SHA-256 is stored (a database leak never exposes usable links). Valid 24 hours.
 *  - Accounts created before verification existed have no `emailVerified` value and
 *    are treated as verified, so nobody is locked out by this change.
 *  - Resending never reveals whether an email is registered, and is rate limited
 *    per account (RESEND_COOLDOWN_MS) to prevent mail bombing.
 */
const crypto = require('crypto');
const User = require('../models/User');
const notificationService = require('./notificationService');
const logger = require('../utils/loggers/winston');

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const frontend = () => process.env.FRONTEND_BASE_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:3000';

/** Legacy accounts (no value) count as verified; only an explicit `false` is unverified. */
const isEmailVerified = (user) => user.emailVerified !== false;

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Mark the user as unverified and email a fresh verification link.
 * Mutates and saves `user` (a Mongoose document).
 */
async function startVerification(user) {
  const token = crypto.randomBytes(32).toString('hex');
  user.emailVerified = false;
  user.emailVerificationToken = hashToken(token);
  user.emailVerificationExpires = new Date(Date.now() + TOKEN_TTL_MS);
  user.emailVerificationSentAt = new Date();
  await user.save();

  const link = `${frontend()}/auth/verify-email?token=${token}`;
  if (!process.env.SENDGRID_API_KEY && process.env.NODE_ENV !== 'production') {
    // Local development without email: print the link so the flow can be tested.
    logger.warn(`SENDGRID_API_KEY not set. Email verification link for ${user.email}: ${link}`);
  }
  notificationService.emailVerification({ name: user.name, email: user.email }, link);
}

/** Confirm an email from the link's token. */
async function verify(token) {
  const user = await User.findOne({
    emailVerificationToken: hashToken(String(token)),
    emailVerificationExpires: { $gt: new Date() },
  });
  if (!user) throw httpError('This verification link is invalid or has expired. Request a new one.', 400);

  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();
  return { email: user.email };
}

/**
 * Send a new link. Same answer whether or not the address is registered/unverified.
 * Silently skipped during the per-account cooldown.
 */
async function resend(email) {
  const user = await User.findOne({ email });
  if (!user || isEmailVerified(user)) return;
  const last = user.emailVerificationSentAt ? user.emailVerificationSentAt.getTime() : 0;
  if (Date.now() - last < RESEND_COOLDOWN_MS) return;
  await startVerification(user);
}

module.exports = { startVerification, verify, resend, isEmailVerified, RESEND_COOLDOWN_MS };
