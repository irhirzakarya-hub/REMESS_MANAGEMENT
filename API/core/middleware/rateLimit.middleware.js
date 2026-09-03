'use strict';

/**
 * Rate Limiter Factory
 *
 * Thin wrapper around express-rate-limit with sensible presets.
 *
 * Presets:
 *   'auth'    → 20 requests / 15 min per IP  (login, register, refresh)
 *   'api'     → 200 requests / 15 min per IP (general API)
 *   'strict'  → 5 requests / 15 min per IP   (password reset, 2FA verify)
 *
 * @module core/middleware/rateLimit.middleware
 *
 * @example
 * const { createRateLimiter, rateLimitPresets } = require('../../core/middleware/rateLimit.middleware');
 *
 * // Use a preset:
 * router.post('/login', rateLimitPresets.auth, authController.login);
 *
 * // Custom:
 * router.post('/export', createRateLimiter({ max: 10, windowMs: 60_000 }), handler);
 */

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis').default || require('rate-limit-redis');
const redisClient = require('../db/redis');

/**
 * Create a rate limiter middleware with custom options.
 *
 * @param {Object} options — express-rate-limit options
 * @param {number} [options.windowMs=900000]   — 15 min default
 * @param {number} [options.max=200]           — max requests
 * @param {string} [options.message]           — error message key
 * @returns {Function} Express middleware
 */
function createRateLimiter(options = {}) {
  const { messageKey, ...restOptions } = options;
  const customMsgKey = messageKey || 'rate_limit.general';
  
  return rateLimit({
    store: new RedisStore({
      sendCommand: (...args) => redisClient.call(...args),
    }),
    windowMs: restOptions.windowMs || 15 * 60 * 1000,
    max     : restOptions.max      || 200,
    standardHeaders: true,   // Return rate limit info in `RateLimit-*` headers
    legacyHeaders  : false,   // Disable the `X-RateLimit-*` headers
    handler: (req, res, next, options_internal) => {
      // req.t is populated by i18nMiddleware
      const translatedMessage = req.t ? req.t(customMsgKey) : 'Trop de requêtes. Veuillez patienter.';
      
      res.status(options_internal.statusCode || 429).json({
        success: false,
        message: translatedMessage,
        error: {
          code: 'RATE_LIMIT',
          message: translatedMessage,
        },
      });
    },
    ...restOptions,
  });
}

// ─── Presets ──────────────────────────────────────────────────────────────────

const isDev = process.env.NODE_ENV !== 'production';

const rateLimitPresets = {
  /** Auth endpoints: login, register, refresh — 1000 req in dev, 20 in prod */
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: isDev ? 1000 : 20,
    messageKey: 'rate_limit.auth',
  }),

  /** Standard API endpoints — 5000 req in dev, 200 in prod */
  api: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: isDev ? 5000 : 200,
    messageKey: 'rate_limit.general',
  }),

  /** High-security endpoints: password reset, 2FA verify — 50 req in dev, 5 in prod */
  strict: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: isDev ? 50 : 5,
    messageKey: 'rate_limit.strict',
  }),
};

module.exports = { createRateLimiter, rateLimitPresets };
