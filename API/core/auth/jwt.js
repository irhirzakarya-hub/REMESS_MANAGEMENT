'use strict';

/**
 * JWT Token Management
 *
 * Generates and verifies access/refresh token pairs.
 * Also supports short-lived temp tokens for 2FA flows.
 *
 * Token design:
 *   accessToken  → 15 min, carries: sub, publicId, email, role, roles, jti
 *   refreshToken → 7 days, carries: sub, publicId, type:'refresh', jti
 *   tempToken    → 5 min,  carries: sub, email, purpose:'2fa_verify'
 *
 * Security notes:
 *   • verifyAccessToken() rejects refresh tokens and temp tokens.
 *     Without this, a long-lived refresh token (7d) could be passed as
 *     an access token (15m), bypassing the short expiry window entirely.
 *   • Every token carries a unique `jti` (UUID) enabling per-token revocation.
 *   • decodeWithoutVerify() reads jti/exp from expired tokens so logout
 *     can always deny-list the access token — even if the client sends it
 *     after it has already expired.
 *
 * @module core/auth/jwt
 */

const jwt                 = require('jsonwebtoken');
const { randomUUID }      = require('../crypto/random');
const { parseExpiry }     = require('../utils/date');
const { AuthenticationError, TokenExpiredError } = require('../errors/types');

// ─── Config ──────────────────────────────────────────────────────────────────

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('[core/auth/jwt] JWT_SECRET is not set in environment');
  return secret;
}

function getConfig() {
  return {
    secret         : getSecret(),
    accessExpiry   : process.env.JWT_ACCESS_EXPIRES_IN  || '15m',
    refreshExpiry  : process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    tempExpiry     : process.env.JWT_TEMP_EXPIRES_IN    || '5m',
    issuer         : process.env.JWT_ISSUER             || 'ez-kra-api',
    audience       : process.env.JWT_AUDIENCE           || 'ez-kra-client',
  };
}

// ─── Token generation ─────────────────────────────────────────────────────────

/**
 * Generate an access + refresh token pair.
 *
 * @param {Object} user — must have: _id, id (publicId), email, role, roles[]
 * @returns {{ accessToken: string, refreshToken: string, expiresIn: number }}
 *   expiresIn is the access token lifetime in seconds (for Authorization header management).
 *
 * @example
 * const tokens = generateTokenPair(user);
 * // → { accessToken: 'eyJ...', refreshToken: 'eyJ...', expiresIn: 900 }
 */
function generateTokenPair(user) {
  const cfg = getConfig();
  const accessExpirySeconds  = parseExpiry(cfg.accessExpiry);
  const refreshExpirySeconds = parseExpiry(cfg.refreshExpiry);

  const baseOptions = {
    issuer   : cfg.issuer,
    audience : cfg.audience,
    algorithm: 'HS256',
  };

  const accessToken = jwt.sign(
    {
      sub      : String(user._id),
      publicId : user.id || user.publicId,
      email    : user.email,
      role     : user.role,
      roles    : user.roles ?? (user.role ? [user.role] : []),
      jti      : randomUUID(),
    },
    cfg.secret,
    { ...baseOptions, expiresIn: accessExpirySeconds },
  );

  const refreshToken = jwt.sign(
    {
      sub      : String(user._id),
      publicId : user.id || user.publicId,
      type     : 'refresh',
      jti      : randomUUID(),
    },
    cfg.secret,
    { ...baseOptions, expiresIn: refreshExpirySeconds },
  );

  return { accessToken, refreshToken, expiresIn: accessExpirySeconds };
}

/**
 * Generate a short-lived temp token for 2FA verification.
 *
 * @param {Object} user — must have: _id, email, role
 * @returns {string} temp JWT
 */
function generateTempToken(user) {
  const cfg = getConfig();

  return jwt.sign(
    {
      sub              : String(user._id),
      email            : user.email,
      role             : user.role,
      purpose          : '2fa_verify',
      twoFactorRequired: true,
      jti              : randomUUID(),
    },
    cfg.secret,
    {
      expiresIn: parseExpiry(cfg.tempExpiry),
      issuer   : cfg.issuer,
      audience : cfg.audience,
      algorithm: 'HS256',
    },
  );
}

// ─── Token verification ───────────────────────────────────────────────────────

/**
 * Verify and decode an access token.
 *
 * Rejects:
 *   - refresh tokens (type === 'refresh')
 *   - 2FA temp tokens (purpose === '2fa_verify')
 *   - expired tokens
 *   - invalid signature
 *
 * @param {string} token
 * @returns {Object} decoded payload
 * @throws {TokenExpiredError|AuthenticationError}
 */
function verifyAccessToken(token) {
  const cfg = getConfig();

  let decoded;
  try {
    decoded = jwt.verify(token, cfg.secret, {
      issuer    : cfg.issuer,
      audience  : cfg.audience,
      algorithms: ['HS256'],
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new TokenExpiredError('Access token expired');
    }
    throw new AuthenticationError('Invalid access token', 'AUTH_001');
  }

  // Reject refresh tokens — same secret, longer expiry: prevent privilege escalation
  if (decoded.type === 'refresh') {
    throw new AuthenticationError('Invalid token type: refresh token cannot be used as access token', 'AUTH_001');
  }

  // Reject 2FA temp tokens — restricted scope, not full access
  if (decoded.purpose === '2fa_verify') {
    throw new AuthenticationError('Invalid token type: 2FA temp token cannot be used as access token', 'AUTH_001');
  }

  return decoded;
}

/**
 * Verify and decode a refresh token.
 *
 * @param {string} token
 * @returns {{ sub: string, publicId: string, type: 'refresh', jti: string }}
 * @throws {AuthenticationError}
 */
function verifyRefreshToken(token) {
  const cfg = getConfig();

  let decoded;
  try {
    decoded = jwt.verify(token, cfg.secret, {
      issuer    : cfg.issuer,
      audience  : cfg.audience,
      algorithms: ['HS256'],
    });
  } catch {
    throw new AuthenticationError('Invalid or expired refresh token', 'AUTH_006');
  }

  if (decoded.type !== 'refresh') {
    throw new AuthenticationError('Invalid token type: expected refresh token', 'AUTH_006');
  }

  return decoded;
}

/**
 * Verify and decode a 2FA temp token.
 *
 * @param {string} token
 * @returns {Object} decoded payload
 * @throws {AuthenticationError}
 */
function verifyTempToken(token) {
  const cfg = getConfig();

  let decoded;
  try {
    decoded = jwt.verify(token, cfg.secret, {
      issuer    : cfg.issuer,
      audience  : cfg.audience,
      algorithms: ['HS256'],
    });
  } catch {
    throw new AuthenticationError('Invalid or expired 2FA token', 'AUTH_007');
  }

  if (decoded.purpose !== '2fa_verify') {
    throw new AuthenticationError('Invalid token type: expected 2FA temp token', 'AUTH_007');
  }

  return decoded;
}

/**
 * Decode a token WITHOUT verifying signature or expiry.
 *
 * Use ONLY for reading jti/exp from an already-trusted context
 * (e.g. the logout handler, where authMiddleware already verified it).
 *
 * @param {string} token
 * @returns {Object|null} payload or null if malformed
 */
function decodeWithoutVerify(token) {
  return jwt.decode(token);
}

module.exports = {
  generateTokenPair,
  generateTempToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyTempToken,
  decodeWithoutVerify,
};
