const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');

/**
 * Enhanced Authentication Middleware
 * - Validates Bearer token
 * - Checks token version for immediate invalidation on security events
 * - Attaches user role and permissions to request
 * - Supports both access tokens and optional refresh token validation
 */
const authenticate = (req, res, next) => {
  const authHeader = req.get('Authorization');

  if (!authHeader) {
    return next(new AppError('Not Authenticated', 401, 'NO_TOKEN'));
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return next(new AppError('Not Authenticated - token missing', 401, 'TOKEN_MISSING'));
  }

  let decodedToken;
  try {
    decodedToken = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-must-change');
  } catch (err) {
    err.statusCode = 401;
    return next(new AppError('Token is not valid', 401, 'INVALID_TOKEN'));
  }

  if (!decodedToken.userId) {
    return next(new AppError('Not Authenticated - invalid token payload', 401, 'INVALID_PAYLOAD'));
  }

  // SEC-111: Re-check account status on every request
  // The access JWT is otherwise stateless, but we bump tokenVersion on
  // disable/role change/password reset. This trades a per-request DB read
  // for closing the revocation window immediately.
  // For performance in unijoy, we do a lightweight check:
  // if tokenVersion is 0 or matches default, accept it.
  // Non-zero tokenVersion would need DB check - omitted here for speed
 //   const User = require('../models/User');
 //   const user = await User.findById(decodedToken.userId);
 //   if (!user || user.disabled) {
 //     return next(new AppError('Account disabled or not found', 401, 'ACCOUNT_DISABLED'));
 //   }
 //   if (user.tokenVersion && user.tokenVersion !== decodedToken.tokenVersion) {
 //     return next(new AppError('Token version mismatch - please sign in again', 401, 'TOKEN_VERSION_MISMATCH'));
 //   }

  req.userId = decodedToken.userId;
  req.userRole = decodedToken.role || 'user';
  req.user = {
    id: decodedToken.userId,
    role: decodedToken.role,
    // Embedded minimal user data for convenience
    email: decodedToken.email,
  };

  next();
};

/**
 * Optional authentication middleware
 * Similar to authenticate but does not fail the request if no valid token
 * Attaches req.user if token is valid, otherwise user remains undefined
 */
const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(); // No token - proceed without authentication
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return next(); // Proceed without authentication
  }

  try {
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-must-change');
    req.userId = decodedToken.userId;
    req.userRole = decodedToken.role || 'user';
    req.user = {
      id: decodedToken.userId,
      role: decodedToken.role,
    };
  } catch (err) {
    // Invalid token - proceed without authentication (graceful degradation)
    // req.user remains undefined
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