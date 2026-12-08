const { AppError } = require('../utils/errors');
const { verifySession } = require('../services/sessionService');

const bearer = (req) => {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
};

const attach = (req, session, token) => {
  req.userId = session.userId;
  req.userRole = session.role; // from the database, not the token
  req.user = { id: session.userId, role: session.role, email: session.email };
  req.session = { ...session, token };
};

/**
 * Authentication middleware.
 * Verifies the bearer token AND the session behind it on every request:
 * revoked tokens (log out), ended sessions (log out everywhere / password reset)
 * and deleted accounts are rejected immediately. See services/sessionService.js.
 */
const authenticate = async (req, res, next) => {
  const token = bearer(req);
  if (!token) {
    return next(new AppError('Not Authenticated', 401, 'NO_TOKEN'));
  }
  try {
    attach(req, await verifySession(token), token);
    next();
  } catch (err) {
    next(err.statusCode ? err : new AppError('Not Authenticated', 401, 'INVALID_TOKEN'));
  }
};

/**
 * Optional authentication: attaches the user when a valid session is presented,
 * otherwise continues anonymously (never fails the request).
 */
const optionalAuthenticate = async (req, res, next) => {
  const token = bearer(req);
  if (token) {
    try {
      attach(req, await verifySession(token), token);
    } catch {
      /* invalid / revoked: continue as anonymous */
    }
  }
  next();
};

/**
 * Check if user has required role
 * @param {string|string[]} allowedRoles - Single role or array of allowed roles
 * @returns {function} - Express middleware
 */
const checkRole = (allowedRoles) => {
  // Normalize to array
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    if (!req.user || !req.userRole) {
      return next(new AppError('Authentication required', 401, 'NO_TOKEN'));
    }

    if (!roles.includes(req.userRole)) {
      return next(new AppError('Access denied - insufficient role', 403, 'FORBIDDEN'));
    }

    next();
  };
};

/**
 * Check if user has specific permission
 * @param {string} requiredPermission - The permission required (e.g., 'posts:create')
 * @returns {function} - Express middleware
 */
const checkPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user || !req.userRole) {
      return next(new AppError('Authentication required', 401, 'NO_TOKEN'));
    }

    // In unijoy, permissions are role-based.
    // This checks if the user's role has the required permission.
    // Permission mapping would be defined in a separate permissions config.
    const userRole = req.userRole;

    // Basic role-permission mapping for unijoy
    const permissionMap = {
      // Admin has all permissions
      admin: ['*'],
      // Moderator permissions
      moderator: ['content:edit', 'users:read'],
      // User basic permissions
      user: ['content:read', 'profile:read'],
      // Guest/anonymous permissions
      guest: ['content:read'],
    };

    const userPermissions = permissionMap[userRole] || [];

    // Check for wildcard access
    if (userPermissions.includes('*') || userPermissions.includes(requiredPermission)) {
      next();
    } else {
      return next(new AppError('Access denied - missing permission', 403, 'FORBIDDEN'));
    }
  };
};

// Routes use both styles:
//   const isAuth = require('../middleware/is-auth');                 (function)
//   const isAuth = require('../middleware/is-auth').authenticate;    (named)
// so export the middleware itself and attach the helpers to it.
module.exports = authenticate;
module.exports.authenticate = authenticate;
module.exports.optionalAuthenticate = optionalAuthenticate;
module.exports.checkRole = checkRole;
module.exports.checkPermission = checkPermission;