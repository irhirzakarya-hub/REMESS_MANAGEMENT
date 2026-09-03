'use strict';

/**
 * Global Error Handler — Express
 *
 * Catches all errors thrown in routes/middleware and converts them to a
 * consistent JSON envelope: { success: false, error: { code, message, field?, detail? } }
 *
 * Handles:
 *   - AppError subclasses (operational errors)
 *   - Mongoose CastError → 400
 *   - Mongoose duplicate key E11000 → 409
 *   - Mongoose ValidationError → 400
 *   - JWT JsonWebTokenError → 401
 *   - JWT TokenExpiredError → 401
 *   - Everything else → 500 (detail hidden in production)
 *
 * @module core/errors/handler
 */

const { AppError, AuthenticationError, TokenExpiredError, ConflictError, ValidationError } = require('./types');

const IS_DEV = process.env.NODE_ENV !== 'production';

// ─── Mongoose & JWT normalizers ─────────────────────────────────────────────

function normalizeCastError(err) {
  return new ValidationError(`Invalid value for field "${err.path}": ${err.value}`);
}

function normalizeDuplicateKeyError(err) {
  const keys    = err.keyPattern ? Object.keys(err.keyPattern) : [];
  const field   = keys.find(k => k !== 'organization') || keys[0];
  const message = field
    ? `"${field}" already in use. Please choose a different value.`
    : 'A duplicate value was detected.';
  return new ConflictError(message, field);
}

function normalizeMongooseValidationError(err) {
  const messages = Object.values(err.errors).map(e => e.message);
  return new ValidationError(`Validation failed: ${messages.join('. ')}`);
}

// ─── Response builder ────────────────────────────────────────────────────────

/**
 * Build the final JSON error response.
 * In development: includes stack + detail for fast debugging.
 * In production: hides internals, shows generic message for non-operational errors.
 */
function buildErrorResponse(err, req) {
  const isOperational = err.isOperational !== false;
  let message = isOperational ? err.message : 'An unexpected error occurred. Please try again.';
  if (req && req.t) {
    // Support "key::arg0,arg1" format for dynamic interpolation (e.g. "auth.account_locked::14")
    if (message && message.includes('::')) {
      const [key, argsStr] = message.split('::');
      const args = argsStr.split(',').map(a => a.trim());
      message = req.t(key, args);
    } else {
      message = req.t(message);
    }
  }

  return {
    success: false,
    error: {
      code    : err.code    || 'SERVER_ERROR',
      message,
      ...(err.field  ? { field: err.field }         : {}),
      ...(err.detail ? { detail: err.detail } : {}),
    },
    stack: err.stack,
  };
}

// ─── Global error handler ────────────────────────────────────────────────────

/**
 * Express global error handler.
 * Must be the LAST middleware registered in app.js (4-argument function).
 *
 * @param {Error}    err
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next
 */
function globalErrorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let error = err;

  // — Mongoose CastError (invalid ObjectId, enum, etc.)
  if (err.name === 'CastError') {
    error = normalizeCastError(err);
  }
  // — MongoDB duplicate key (unique index)
  else if (err.code === 11000) {
    error = normalizeDuplicateKeyError(err);
  }
  // — Mongoose schema ValidationError
  else if (err.name === 'ValidationError' && err.errors) {
    error = normalizeMongooseValidationError(err);
  }
  // — JWT invalid
  else if (err.name === 'JsonWebTokenError') {
    error = new AuthenticationError('Invalid token. Please log in again.', 'AUTH_001');
  }
  // — JWT expired
  else if (err.name === 'TokenExpiredError') {
    error = new TokenExpiredError('Your session has expired. Please log in again.');
  }

  // Log non-operational errors as errors; operational ones as warnings
  if (error.isOperational === false) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}`);
    console.error(error.stack || error.message);
  } else if (IS_DEV) {
    console.warn(`[WARN] ${req.method} ${req.originalUrl} — ${error.message}`);
  }

  const status = error.httpStatus || (error instanceof AppError ? error.httpStatus : 500) || 500;
  return res.status(status).json(buildErrorResponse(error, req));
}

/**
 * 404 handler — attach BEFORE globalErrorHandler for unmatched routes.
 *
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next
 */
function notFoundHandler(req, res, next) {
  const { AppError: AE } = require('./types');
  next(new AE(`Route ${req.method} ${req.originalUrl} not found`, 'NOT_FOUND', 404));
}

module.exports = { globalErrorHandler, notFoundHandler };
