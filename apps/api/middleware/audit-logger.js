/**
 * Audit Logger Middleware for unijoy API
 * - Logs all API requests and responses
 * - Tracks user activity for security and analytics
 * - Includes request ID for tracing
 * - Sanitizes sensitive data before logging
 */
const logger = require('../utils/logger'); // Assuming a logger utility exists;

/**
 * Generate a unique request ID for tracing
 * @returns {string} - Unique request ID
 */
const generateRequestId = () => {
  return `req-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`;
};

/**
 * Audit log entry structure
 * @typedef {object} AuditLogEntry
 * @property {string} requestId - Unique request identifier
 * @property {string} method - HTTP method
 * @property {string} path - Request path
 * @property {string} ip - Client IP address
 * @property {string} userId - Authenticated user ID (if any)
 * @property {string} userRole - User role (if authenticated)
 * @property {number} statusCode - Response status code
 * @property {number} responseTime - Response time in milliseconds
 * @property {string} userAgent - User agent string
 */

/**
 * Audit logging middleware
 * Logs incoming requests and outgoing responses for security and analytics
 */
const auditLogger = (req, res, next) => {
  const requestId = req.requestId || generateRequestId();
  const startTime = Date.now();

  // Capture original res.end
  const originalEnd = res.end;
  const chunks = [];

  res.end = function(chunk, encoding) {
    chunks.push(chunk);
    return originalEnd.apply(this, arguments);
  };

  // On response finish, log the audit entry
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const userId = req.userId || 'anonymous';
    const userRole = req.userRole || 'guest';
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const userAgent = req.get('User-Agent') || '';

    const auditEntry = {
      requestId,
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      query: req.query ? Object.keys(req.query).length > 0 ? Object.keys(req.query) : null : null,
      ip,
      userId,
      userRole,
      statusCode: res.statusCode,
      responseTime: duration,
      userAgent,
      // Sanitize: don't log sensitive data
      // - No passwords, tokens, or PII in the log
    };

    // Log the audit entry
    // In production, this would be sent to a logging service or database
    // For now, we use the general logger
    logger.info(
      {
        audit: auditEntry,
        correlationId: requestId,
      },
      `API Request: ${req.method} ${req.path}`
    );
  });

  next();
};

/**
 * Log specific action (for use in controllers)
 * @param {object} options - Log options
 * @param {string} options.action - Action being performed
 * @param {string} options.resource - Resource being accessed
 * @param {string} [options.details] - Additional details
 */
const logAction = ({ action, resource, details } = {}) => {
  const requestId = req.requestId || generateRequestId();
  const userId = req.userId || 'anonymous';

  logger.info(
    {
      audit: {
        requestId,
        action,
        resource,
        userId,
        ...(details && { details }),
      },
      correlationId: requestId,
    },
    `Action: ${action} on ${resource}`
  );
};

/**
 * Error logging for failed requests
 * @param {object} options - Error log options
 * @param {string} options.error - Error description
 * @param {string} [options.path] - Request path
 * @param {number} [options.statusCode] - Response status code
 */
const logError = ({ error, path, statusCode } = {}) => {
  logger.error(
    {
      audit: {
        error,
        path: path || req?.path,
        statusCode: statusCode || res?.statusCode,
      },
      correlationId: req?.requestId,
    },
    `Request failed: ${error}`
  );
};

// Export middleware and logging functions
module.exports = {
  auditLogger,
  logAction,
  logError,
  generateRequestId,
};