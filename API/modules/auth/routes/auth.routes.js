'use strict';

/**
 * Auth Routes
 *
 * Public endpoints: register, login, refresh
 * Protected endpoints: logout, logout-all, me
 *
 * @module modules/auth/auth.routes
 */

const router = require('express').Router();

const AuthController   = require('../controllers/auth.controller');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { rateLimitPresets } = require('../../../core/middleware/rateLimit.middleware');
const {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
} = require('../validations/auth.validation');

// ─── Public routes (rate-limited) ─────────────────────────────────────────────

router.post(
  '/register',
  rateLimitPresets.auth,
  validateBody(registerSchema),
  AuthController.register,
);

router.post(
  '/login',
  rateLimitPresets.auth,
  validateBody(loginSchema),
  AuthController.login,
);

router.post(
  '/refresh',
  rateLimitPresets.auth,
  validateBody(refreshTokenSchema),
  AuthController.refreshToken,
);

// ─── Protected routes ─────────────────────────────────────────────────────────

router.post(
  '/logout',
  authMiddleware(),
  validateBody(logoutSchema),
  AuthController.logout,
);

router.post(
  '/logout-all',
  authMiddleware(),
  AuthController.logoutAll,
);

router.get(
  '/me',
  authMiddleware(),
  AuthController.getMe,
);

module.exports = router;
