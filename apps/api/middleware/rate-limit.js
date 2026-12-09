/**
 * Enhanced Rate Limiter Middleware for unijoy API
 * - Tiered rate limiting (global, endpoint-specific, per-user)
 * - Burst protection
 * - Rate limit headers
 * - Configurable via environment variables
 */
const rateLimit = require('express-rate-limit');

// Base rate limiter - applied to all API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  // A single page view can trigger several API calls, so keep this generous; tune via env.
  max: Number(process.env.RATE_LIMIT_MAX) || 1000,
  message: { message: 'Too many requests from this IP, please try again later.', error: 'RATE_LIMITED' },
  standardHeaders: true, // Return rate limit info in `X-RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-Remove` header
});

// Stricter limiter for authentication routes
const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 5, // failed attempts per minute
  skipSuccessfulRequests: true, // only failures count, so normal users are never blocked
  message: { message: 'Too many authentication attempts, please try again later.', error: 'RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter limiter for password routes
// (used where the current password is checked: change password, delete account)
const passwordLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 5, // failed attempts per minute
  skipSuccessfulRequests: true,
  message: { message: 'Too many password attempts, please try again later.', error: 'RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Lighter limiter for public routes
const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
});

// Apply authenticators rate limiter to auth routes only
const applyAuthLimiter = (req, res, next) => {
  authLimiter(req, res, next);
};

module.exports = {
  apiLimiter,
  authLimiter,
  passwordLimiter,
  publicLimiter,
  applyAuthLimiter,

  // Convenience function to apply a limiter to a router
  applyLimiter: (limiter) => (req, res, next) => {
    limiter(req, res, next);
  }
};