const { validationResult } = require('express-validator');

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const sessionService = require('../services/sessionService');
const emailVerificationService = require('../services/emailVerificationService');
const { AppError } = require('../utils/errors');

const nodemailer = require('nodemailer');

const User = require('../models/User');
const logger = require('../utils/loggers/winston');

const FRONTEND_BASE_URL =
  process.env.FRONTEND_BASE_URL ||
  process.env.FRONTEND_ORIGIN ||
  'http://localhost:3000';
const FROM_EMAIL = process.env.FROM_EMAIL || 'no-reply@unijoy.app';
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

// SendGrid over standard SMTP (username is literally "apikey").
// Replaces nodemailer-sendgrid-transport, which pulled in the deprecated `sendgrid`
// v1 client and with it critical vulnerabilities (lodash, request, ...).
const transporter = nodemailer.createTransport({
  host: 'smtp.sendgrid.net',
  port: 587,
  secure: false, // upgraded with STARTTLS
  auth: {
    user: 'apikey',
    pass: process.env.SENDGRID_API_KEY,
  },
});

// Used to spend the same bcrypt time when the email does not exist, so response
// timing does not reveal which emails are registered.
const dummyHashPromise = bcrypt.hash(crypto.randomBytes(16).toString('hex'), 12);

// Reset tokens are stored hashed: a database leak must not yield usable reset links.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const httpError = (message, statusCode, data) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (data) error.data = data;
  return error;
};

const assertValid = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw httpError('Validation failed', 422, errors.array());
  }
};

// POST /auth/signup
exports.signUp = async (req, res, next) => {
  try {
    assertValid(req);

    const { email, name, password, role, hostCategory, profileInfo } = req.body;

    // Defense in depth: admins can never be created through public sign-up.
    if (role !== 'user' && role !== 'host') {
      throw httpError('Invalid role', 400);
    }
    if (role === 'host' && (!hostCategory || !profileInfo)) {
      throw httpError('Host category and profile info are required for host accounts.', 400);
    }

    const hashedPw = await bcrypt.hash(password, 12);
    const user = await new User({
      email,
      password: hashedPw,
      name,
      role,
      hostStatus: role === 'host' ? 'pending' : undefined,
      hostCategory: role === 'host' ? hostCategory : undefined,
      profileInfo: role === 'host' ? profileInfo : undefined,
    }).save();

    await emailVerificationService.startVerification(user);

    res.status(201).json({
      message:
        user.role === 'host'
          ? 'Host account created. Confirm your email; an admin will then review your request.'
          : 'Account created. Check your email to confirm your address before signing in.',
      userId: user._id,
      emailVerificationRequired: true,
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/login
exports.login = async (req, res, next) => {
  try {
    assertValid(req);

    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // Same message and same bcrypt cost whether the email exists or not.
    const passwordOk = await bcrypt.compare(
      password,
      user ? user.password : await dummyHashPromise
    );
    if (!user || !passwordOk) {
      throw httpError('Invalid email or password.', 401);
    }

    // Only after the password was verified: reveal that the email needs confirming.
    if (!emailVerificationService.isEmailVerified(user)) {
      throw new AppError(
        'Please confirm your email address first. Check your inbox for the verification link.',
        403,
        'EMAIL_NOT_VERIFIED'
      );
    }

    // Only reveal host approval state after the password was verified.
    if (user.role === 'host' && user.hostStatus !== 'approved') {
      throw httpError(
        user.hostStatus === 'rejected'
          ? 'Your host account request was rejected.'
          : 'Host is not approved yet',
        403
      );
    }

    const token = sessionService.signToken(user);

    res.status(200).json({
      message: 'Logged in successfully',
      token,
      userId: user._id.toString(),
      role: user.role,
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/reset-password
// Always answers with the same message so it cannot be used to discover accounts.
exports.postReset = async (req, res, next) => {
  const genericResponse = {
    message:
      'If an account exists for this email, a password reset link has been sent.',
  };

  try {
    assertValid(req);

    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const token = crypto.randomBytes(32).toString('hex');
    user.resetToken = hashToken(token);
    user.resetTokenExpiration = Date.now() + RESET_TOKEN_TTL_MS;
    await user.save();

    const resetLink = `${FRONTEND_BASE_URL}/auth/new-password?token=${token}`;

    if (!process.env.SENDGRID_API_KEY) {
      if (process.env.NODE_ENV !== 'production') {
        // Local development without email: print the link so the flow can be tested.
        logger.warn(`SENDGRID_API_KEY not set. Password reset link for ${user.email}: ${resetLink}`);
      } else {
        logger.error('SENDGRID_API_KEY not set: password reset email was not sent.');
      }
      return res.status(200).json(genericResponse);
    }

    try {
      await transporter.sendMail({
        to: user.email,
        from: FROM_EMAIL,
        subject: 'Password Reset Request',
        html: `
          <p>You requested a password reset.</p>
          <p>Click this <a href="${resetLink}">link</a> to set a new password. The link is valid for 1 hour.</p>
          <p>If you did not request this, please ignore this email.</p>
        `,
      });
    } catch (mailErr) {
      // Do not reveal the failure to the caller (it would confirm the account exists).
      logger.error(`Password reset email failed: ${mailErr.message}`);
    }

    res.status(200).json(genericResponse);
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/new-password
exports.postNewPassword = async (req, res, next) => {
  try {
    assertValid(req);

    const user = await User.findOne({
      resetToken: hashToken(req.body.token),
      resetTokenExpiration: { $gt: Date.now() },
    });
    if (!user) {
      throw httpError('Invalid or expired reset link. Please request a new one.', 400);
    }

    user.password = await bcrypt.hash(req.body.password, 12);
    user.resetToken = undefined;
    user.resetTokenExpiration = undefined;
    // A password reset ends every existing session (e.g. a stolen token).
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    res.status(200).json({ message: 'Password has been reset successfully.' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/logout - end THIS session (the token used for the request).
exports.logout = async (req, res, next) => {
  try {
    await sessionService.revokeSession(req.session);
    res.status(200).json({ message: 'Logged out.' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/logout-all - end every session of the user, on every device.
exports.logoutAll = async (req, res, next) => {
  try {
    await sessionService.revokeAllSessions(req.userId);
    res.status(200).json({ message: 'Logged out from all devices.' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/verify-email  { token } - confirm the address from the emailed link
exports.verifyEmail = async (req, res, next) => {
  try {
    assertValid(req);
    const { email } = await emailVerificationService.verify(req.body.token);
    res.status(200).json({ message: 'Your email address is confirmed. You can sign in now.', email });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// POST /auth/resend-verification  { email } - same answer whether or not the email exists
exports.resendVerification = async (req, res, next) => {
  try {
    assertValid(req);
    await emailVerificationService.resend(req.body.email);
    res.status(200).json({
      message: 'If this address has an account waiting for confirmation, a new link has been sent.',
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};
