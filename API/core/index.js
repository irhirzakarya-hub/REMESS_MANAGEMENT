'use strict';

/**
 * @module core
 *
 * Public API — re-exports all core utilities.
 * Import from here in modules:
 *   const { authMiddleware, AppError, hashSHA256 } = require('../../core');
 */

// ─── Crypto ───────────────────────────────────────────────────────────────────
const crypto     = require('./crypto');

// ─── Utils ────────────────────────────────────────────────────────────────────
const { parseExpiry, fromNow, isExpired, secondsUntil, toISOString } = require('./utils/date');
const { retry }  = require('./utils/retry');

// ─── Errors ───────────────────────────────────────────────────────────────────
const errors     = require('./errors');

// ─── Response ─────────────────────────────────────────────────────────────────
const response   = require('./response');

// ─── Auth ─────────────────────────────────────────────────────────────────────
const auth       = require('./auth');

// ─── Database ─────────────────────────────────────────────────────────────────
const db         = require('./db');

// ─── Security ─────────────────────────────────────────────────────────────────
const security   = require('./security');

// ─── Middleware ───────────────────────────────────────────────────────────────
const middleware = require('./middleware');

// ─── Export all ───────────────────────────────────────────────────────────────

module.exports = {
  // Crypto
  ...crypto,

  // Utils
  parseExpiry, fromNow, isExpired, secondsUntil, toISOString, retry,

  // Errors
  ...errors,

  // Response
  ...response,

  // Auth
  ...auth,

  // DB
  ...db,

  // Security
  ...security,

  // Middleware
  ...middleware,
};
