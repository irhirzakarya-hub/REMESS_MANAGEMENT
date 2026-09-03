'use strict';

/**
 * Auth Middleware — JWT Verification + JTI Deny-list + User Loading
 *
 * Two modes:
 *   authMiddleware   — required auth: rejects requests without valid token
 *   optionalAuth     — optional: sets req.user if token present, continues if not
 *
 * Flow:
 *   1. Extract Bearer token from Authorization header
 *   2. verifyAccessToken() → rejects refresh/temp tokens automatically
 *   3. isJtiRevoked(jti)  → deny-list check (fail-open)
 *   4. _userLoader(payload) → load full user from DB
 *   5. user.status check  → reject blocked/inactive accounts
 *   6. Set req.user = user document
 *
 * The user loader is configured once at startup via configureAuthLoader().
 * This keeps core/ decoupled from any specific User model.
 *
 * @module core/middleware/auth.middleware
 */

const { verifyAccessToken }                  = require('../auth/jwt');
const { isJtiRevoked }                       = require('../auth/revocation');
const { AuthenticationError, ForbiddenError } = require('../errors/types');

// ─── User Loader ─────────────────────────────────────────────────────────────

let _userLoader = null;

/**
 * Register the user loader function.
 * Called once at startup (e.g. in modules/users/user.service.js or app.js).
 *
 * @param {(payload: { sub: string, role: string }) => Promise<Object|null>} loader
 *
 * @example
 * // In app.js or modules/auth/module setup:
 * const { configureAuthLoader } = require('./core/middleware/auth.middleware');
 * configureAuthLoader(async ({ sub }) => User.findById(sub).select('+permissions'));
 */
function configureAuthLoader(loader) {
  if (_userLoader) {
    throw new Error('[core/auth] configureAuthLoader() was already called. Only one loader allowed.');
  }
  _userLoader = loader;
}

/** @internal — for tests only */
function _resetAuthLoader() { _userLoader = null; }

// ─── Token extraction ─────────────────────────────────────────────────────────

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim() || null;
  }
  if (req.query && req.query.token) {
    return req.query.token.trim() || null;
  }
  return null;
}

// ─── Core resolve logic ───────────────────────────────────────────────────────

async function resolveUser(token) {
  const payload = verifyAccessToken(token); // throws AuthenticationError/TokenExpiredError

  // JTI deny-list check (fail-open — see revocation.js for policy explanation)
  if (await isJtiRevoked(payload.jti)) {
    throw new AuthenticationError('Token has been revoked. Please log in again.', 'AUTH_003');
  }

  if (!_userLoader) {
    // No loader: return minimal user from JWT payload (useful for microservices)
    return {
      _id  : payload.sub,
      id   : payload.publicId,
      email: payload.email,
      role : payload.role,
      roles: payload.roles ?? (payload.role ? [payload.role] : []),
    };
  }

  const user = await _userLoader({ sub: payload.sub, role: payload.role });

  if (!user) {
    throw new ForbiddenError('Account not found or has been deactivated.', 'AUTH_004');
  }

  // Extra integrity check — prevent token/user mismatch after an ID migration
  if (String(user._id) !== payload.sub) {
    throw new AuthenticationError('Token user mismatch. Please log in again.', 'AUTH_005');
  }

  if (user.status === 'blocked') {
    throw new ForbiddenError('Your account has been suspended. Contact support.', 'AUTH_004');
  }

  return user;
}

// ─── Middlewares ──────────────────────────────────────────────────────────────

/**
 * Required auth middleware.
 * Rejects requests without a valid Bearer token.
 *
 * @returns {Function} Express middleware
 *
 * @example
 * router.post('/logout', authMiddleware(), authController.logout);
 */
function authMiddleware() {
  return async function requireAuth(req, res, next) {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AuthenticationError('No authentication token provided.', 'AUTH_000'));
    }
    try {
      req.user = await resolveUser(token);
      // Store raw token for logout to deny-list it without re-verification
      req._accessToken = token;
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Optional auth middleware.
 * Sets req.user if a valid token is present; continues silently if not.
 * Never throws — use for routes where auth enhances but isn't required.
 *
 * @returns {Function} Express middleware
 */
function optionalAuth() {
  return async function optionalAuthCheck(req, res, next) {
    const token = extractBearerToken(req);
    if (token) {
      try {
        req.user = await resolveUser(token);
        req._accessToken = token;
      } catch {
        // Invalid/expired token — continue as unauthenticated
      }
    }
    next();
  };
}

module.exports = {
  authMiddleware,
  optionalAuth,
  configureAuthLoader,
  _resetAuthLoader,
};
