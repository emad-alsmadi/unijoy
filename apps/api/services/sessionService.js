/**
 * Access-token sessions with server-side revocation.
 *
 *  - Every token carries a unique id (`jti`) and the user's `tokenVersion` (`tv`).
 *  - Log out (this device):  the token's jti goes on a denylist until it expires.
 *  - Log out everywhere / password reset / host approval revoked:
 *    the user's tokenVersion is incremented, so every older token stops working.
 *  - Each request re-reads the user: deleted accounts are rejected immediately and
 *    the role comes from the database, not from the (possibly stale) token.
 *
 * Tokens issued before this existed have no jti/tv: they are accepted while the
 * user's tokenVersion is still 0 and die at the first "log out everywhere".
 */
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const { AppError } = require('../utils/errors');

const TOKEN_TTL = '1d';
const secret = () => process.env.JWT_SECRET || 'fallback-secret-must-change';

function signToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      tv: user.tokenVersion || 0,
    },
    secret(),
    { expiresIn: TOKEN_TTL, jwtid: crypto.randomUUID() }
  );
}

/**
 * Verify a bearer token and the session behind it.
 * @returns {Promise<{ userId: string, role: string, email: string, jti?: string, exp: number }>}
 * @throws AppError 401 when the token is invalid, expired, revoked or the account is gone.
 */
async function verifySession(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, secret());
  } catch (err) {
    throw new AppError(
      err.name === 'TokenExpiredError' ? 'Session expired, please sign in again' : 'Token is not valid',
      401,
      err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
    );
  }
  if (!decoded.userId) {
    throw new AppError('Not Authenticated - invalid token payload', 401, 'INVALID_PAYLOAD');
  }

  const [user, revoked] = await Promise.all([
    User.findById(decoded.userId).select('role email tokenVersion').lean(),
    decoded.jti ? RevokedToken.exists({ jti: decoded.jti }) : null,
  ]);

  if (!user) throw new AppError('Account not found', 401, 'ACCOUNT_NOT_FOUND');
  if (revoked) throw new AppError('Session ended, please sign in again', 401, 'TOKEN_REVOKED');
  if ((decoded.tv || 0) !== (user.tokenVersion || 0)) {
    throw new AppError('Session ended, please sign in again', 401, 'TOKEN_REVOKED');
  }

  return { userId: String(user._id), role: user.role, email: user.email, jti: decoded.jti, exp: decoded.exp };
}

/** Log out one device. Legacy tokens without a jti fall back to ending all sessions. */
async function revokeSession(session) {
  if (!session.jti) return revokeAllSessions(session.userId);
  try {
    await RevokedToken.create({
      jti: session.jti,
      user: session.userId,
      expiresAt: new Date(session.exp * 1000),
    });
  } catch (err) {
    if (err.code !== 11000) throw err; // already revoked: fine (idempotent)
  }
}

/** End every session of a user (all devices). */
const revokeAllSessions = (userId) => User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });

module.exports = { signToken, verifySession, revokeSession, revokeAllSessions };
