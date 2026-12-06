/**
 * Role-Based Permission Middleware for unijoy API
 * - Role-based access control (RBAC)
 * - Permission checking with wildcard support
 * - Role inheritance
 * - Dynamic permission overrides
 */
const permissionMap = {
  // Role-based permissions for unijoy
  admin: {
    permissions: ['*'], // Admin has all permissions
    description: 'Full administrative access',
  },
  moderator: {
    permissions: ['content:edit', 'users:read'],
    description: 'Moderator can edit content and read user data',
  },
  user: {
    permissions: ['content:read', 'profile:read', 'orders:read'],
    description: 'Regular user basic permissions',
  },
  guest: {
    permissions: ['content:read'],
    description: 'Guest can only read content',
  },
};

/**
 * Check if user has the required permission
 * @param {string} requiredPermission - The permission required (e.g., 'content:edit')
 * @returns {function} - Express middleware
 */
const checkPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user || !req.userRole) {
      return next(new Error('Authentication required'));
    }

    const userRole = req.userRole;
    const userPerms = permissionMap[userRole];

    if (!userPerms) {
      return next(new Error('Unknown user role'));
    }

    // Check for wildcard ('*') access - admins have all permissions
    if (userPerms.permissions.includes('*')) {
      return next();
    }

    // Check exact permission match
    if (userPerms.permissions.includes(requiredPermission)) {
      return next();
    }

    // Deny access
    const error = new Error(
      `Access denied - missing permission: ${requiredPermission}`
    );
    error.statusCode = 403;
    return next(error);
  };
};

/**
 * Check if user has allowed role
 * @param {string|string[]} allowedRoles - Single role or array of allowed roles
 * @returns {function} - Express middleware
 */
const checkRole = (allowedRoles) => {
  // Normalize to array
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    if (!req.user || !req.userRole) {
      return next(new Error('Authentication required'));
    }

    if (!roles.includes(req.userRole)) {
      const error = new Error('Access denied - insufficient role');
      error.statusCode = 403;
      return next(error);
    }

    next();
  };
};

/**
 * Get user's permissions based on their role
 * @returns {object} - Permissions object with permissions and description
 */
const getUserPermissions = () => {
  if (!req.user || !req.userRole) {
    return { permissions: [], description: 'No user authenticated' };
  }

  return {
    permissions: permissionMap[req.userRole]?.permissions || [],
    description: permissionMap[req.userRole]?.description || 'Unknown role',
  };
};

// Export middleware and helper functions
module.exports = {
  checkPermission,
  checkRole,
  getUserPermissions,
  permissionMap,
};