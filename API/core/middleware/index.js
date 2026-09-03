'use strict';

/** @module core/middleware */
const { asyncHandler }                            = require('./async.middleware');
const { validateBody, validateParams, validateQuery } = require('./validate.middleware');
const { requireRole, requirePermission, requireAnyPermission } = require('./role.middleware');
const { authMiddleware, optionalAuth, configureAuthLoader } = require('./auth.middleware');
const { createRateLimiter, rateLimitPresets }     = require('./rateLimit.middleware');

module.exports = {
  asyncHandler,
  validateBody, validateParams, validateQuery,
  requireRole, requirePermission, requireAnyPermission,
  authMiddleware, optionalAuth, configureAuthLoader,
  createRateLimiter, rateLimitPresets,
};
