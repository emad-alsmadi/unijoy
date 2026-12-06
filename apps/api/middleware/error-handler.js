/**
 * Enhanced Error Handler Middleware for unijoy API
 * - Categorizes errors by type
 * - Sanitizes messages for production
 * - Adds error codes for client handling
 * - Logs structured error context
 */
const { AppError } = require('../utils/errors');

/**
 * Error categories for consistent handling
 */
const ERROR_CODES = {
  // Client errors (4xx)
  NO_TOKEN: { status: 401, code: 'NO_TOKEN', message: 'Authentication required' },
  INVALID_TOKEN: { status: 401, code: 'INVALID_TOKEN', message: 'Invalid or expired token' },
  FORBIDDEN: { status: 403, code: 'FORBIDDEN', message: 'Access denied' },
  NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Resource not found' },
  VALIDATION_ERROR: { status: 400, code: 'VALIDATION_ERROR', message: 'Validation failed' },
  RATE_LIMITED: { status: 429, code: 'RATE_LIMITED', message: 'Too many requests' },

  // Server errors (5xx)
  INTERNAL_ERROR: { status: 500, code: 'INTERNAL_ERROR', message: 'Internal server error' },
  SERVICE_UNAVAILABLE: { status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Service unavailable' }
};

/**
 * Enhanced error handler middleware
 * @param {Error} err - The error object
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {function} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
  // If it's our custom AppError, use its properties
  if (err instanceof AppError) {
    const codeInfo = ERROR_CODES[err.code] || ERROR_CODES.INTERNAL_ERROR;
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: err.code,
      ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map(val => val.message)
      .join(', ');
    return res.status(400).json({
      success: false,
      message,
      error: 'VALIDATION_ERROR'
    });
  }

  // Handle Mongoose duplicate key errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(409).json({
      success: false,
      message: `${field} already exists`,
      error: 'DUPLICATE_KEY'
    });
  }

  // Handle CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format',
      error: 'INVALID_ID'
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      error: 'INVALID_TOKEN'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
      error: 'TOKEN_EXPIRED'
    });
  }

  // Default: return 500 in production, 500 with stack in development
  const status = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  // Never leak internal error details (DB errors, stack traces) in production.
  const message =
    isProd && status >= 500
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  return res.status(status).json({
    success: false,
    message,
    error: status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
    // express-validator details; the website reads data[].msg
    ...(err.data !== undefined && { data: err.data }),
    ...(!isProd && { stack: err.stack })
  });
};

module.exports = errorHandler;