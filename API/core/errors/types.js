'use strict';

/**
 * Error Types — Application Error Hierarchy
 *
 * AppError is the base. All business errors extend it.
 * Each error carries: message, code (machine-readable), httpStatus, optional field/detail.
 *
 * `isOperational` flag:
 *   true  → expected error (validation, auth, not-found) — log at warn level, safe to show
 *   false → unexpected crash (programmer error) — log at error level, show generic message
 *
 * @module core/errors/types
 */

'use strict';

/**
 * Base error class for all application errors.
 *
 * @example
 * throw new AppError('Subscription expired', 'SUB_001', 402, { detail: { planId: 'pro' } })
 */
class AppError extends Error {
  /**
   * @param {string}  message      — human-readable message (may be i18n key)
   * @param {string}  code         — machine-readable code (e.g. 'AUTH_001')
   * @param {number}  httpStatus   — HTTP status code
   * @param {Object}  [options]
   * @param {string}  [options.field]        — form field that caused the error
   * @param {*}       [options.detail]       — extra context (hidden in production)
   * @param {boolean} [options.isOperational=true]
   */
  constructor(message, code, httpStatus, options = {}) {
    super(message);
    this.name          = this.constructor.name;
    this.code          = code;
    this.httpStatus    = httpStatus;
    this.field         = options.field;
    this.detail        = options.detail;
    this.isOperational = options.isOperational !== false; // default true
    Error.captureStackTrace(this, this.constructor);
  }
}

/** 400 — invalid input data */
class ValidationError extends AppError {
  constructor(message = 'Invalid input', field, detail) {
    super(message, 'VAL_001', 400, { field, detail });
  }
}

/**
 * 401 — missing or invalid credentials.
 *
 * @example throw new AuthenticationError('Token expired', 'AUTH_002')
 */
class AuthenticationError extends AppError {
  constructor(message = 'Authentication required', code = 'AUTH_001') {
    super(message, code, 401);
  }
}

/**
 * 401 — access token expired specifically.
 * Separate from AuthenticationError so the frontend can trigger a silent refresh.
 */
class TokenExpiredError extends AuthenticationError {
  constructor(message = 'Access token expired') {
    super(message, 'AUTH_002');
  }
}

/** 403 — authenticated but insufficient permissions */
class ForbiddenError extends AppError {
  constructor(message = 'Access denied', code = 'AUTH_003') {
    super(message, code, 403);
  }
}

/** 404 — requested resource does not exist */
class NotFoundError extends AppError {
  constructor(message = 'Resource not found', resource) {
    super(message, 'NOT_FOUND', 404, { detail: resource ? { resource } : undefined });
  }
}

/** 409 — resource already exists (duplicate email, etc.) */
class ConflictError extends AppError {
  constructor(message = 'Resource already exists', field) {
    super(message, 'CONFLICT', 409, { field });
  }
}

/** 429 — rate limit exceeded */
class RateLimitError extends AppError {
  constructor(message = 'Too many requests', retryAfter) {
    super(message, 'RATE_LIMIT', 429, { detail: retryAfter ? { retryAfter } : undefined });
  }
}

/**
 * 423 — account temporarily locked after failed logins.
 *
 * Deliberately NOT a RateLimitError. A lockout is about credentials;
 * a rate limit is about traffic. They have different fixes.
 *
 * @param {number} [retryAfter] — seconds until the lockout lifts
 */
class AccountLockedError extends AppError {
  constructor(message = 'Account temporarily locked', retryAfter) {
    super(message, 'ACCOUNT_LOCKED', 423, { detail: retryAfter ? { retryAfter } : undefined });
  }
}

/** 500 — unexpected crash (isOperational = false, never expose details) */
class InternalError extends AppError {
  constructor(message = 'Internal server error', detail) {
    super(message, 'SERVER_ERROR', 500, { detail, isOperational: false });
  }
}

/** 401 — authenticated but missing a required permission scope */
class ScopeError extends AppError {
  constructor(message = 'Insufficient permissions', code = 'SCOPE_001') {
    super(message, code, 401);
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  TokenExpiredError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  AccountLockedError,
  InternalError,
  ScopeError,
};
