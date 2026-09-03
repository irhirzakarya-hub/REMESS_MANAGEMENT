'use strict';

/**
 * Role & Permission Middleware
 *
 * Two guards available:
 *   requireRole(...roles)       — user must have one of the listed roles
 *   requirePermission(...perms) — user must have all listed permissions
 *
 * Both require `req.user` to be set (i.e., authMiddleware must run first).
 *
 * @module core/middleware/role.middleware
 *
 * @example
 * router.get('/admin', authMiddleware, requireRole('owner', 'admin'), handler);
 * router.delete('/data', authMiddleware, requirePermission('data:delete'), handler);
 */

const { ForbiddenError, AuthenticationError } = require('../errors/types');

/**
 * Require the authenticated user to have at least one of the given roles.
 *
 * @param {...string} roles — allowed roles (e.g. 'owner', 'admin', 'user')
 * @returns {Function} Express middleware
 */
function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user) {
      return next(new AuthenticationError('Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError(
        `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
        'AUTH_ROLE',
      ));
    }
    next();
  };
}

/**
 * Require the authenticated user to have ALL the listed permissions.
 *
 * @param {...string} permissions — required permissions (e.g. 'finance:read')
 * @returns {Function} Express middleware
 */
function requirePermission(...permissions) {
  return function checkPermission(req, res, next) {
    if (!req.user) {
      return next(new AuthenticationError('Authentication required'));
    }

    if (req.user.role === 'owner') {
      return next();
    }

    const userPerms = req.user.permissions || [];
    const missing   = permissions.filter(p => !userPerms.includes(p));

    if (missing.length > 0) {
      return next(new ForbiddenError(
        `Missing permissions: ${missing.join(', ')}`,
        'AUTH_SCOPE',
      ));
    }
    next();
  };
}

/**
 * Require ANY one of the given permissions.
 *
 * @param {...string} permissions
 * @returns {Function} Express middleware
 */
function requireAnyPermission(...permissions) {
  return function checkAnyPermission(req, res, next) {
    if (!req.user) {
      return next(new AuthenticationError('Authentication required'));
    }

    if (req.user.role === 'owner') {
      return next();
    }

    const userPerms = req.user.permissions || [];
    const hasAny    = permissions.some(p => userPerms.includes(p));
    if (!hasAny) {
      return next(new ForbiddenError(`Missing required permission`, 'AUTH_SCOPE'));
    }
    next();
  };
}

module.exports = { requireRole, requirePermission, requireAnyPermission };
