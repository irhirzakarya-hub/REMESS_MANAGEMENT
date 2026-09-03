'use strict';

/**
 * Hashing Utilities
 *
 * SHA-256, HMAC-SHA256, and timing-safe comparison.
 * All functions are synchronous and use Node.js built-in crypto.
 *
 * @module core/crypto/hashing
 */

const { createHash, createHmac, timingSafeEqual } = require('node:crypto');

/**
 * Hash a string with SHA-256.
 *
 * Used for fingerprinting (UserAgent + IP + Accept-Language),
 * storing non-secret identifiers, etc.
 *
 * @param {string} input
 * @returns {string} hex digest (64 chars)
 *
 * @example
 * hashSHA256('hello') // → 'b94d27b...'
 */
function hashSHA256(input) {
  return createHash('sha256').update(String(input)).digest('hex');
}

/**
 * HMAC-SHA256 — keyed hash.
 *
 * Used for hashing refresh tokens before storing them in DB.
 * Even if the DB is breached, raw tokens stay hidden.
 *
 * @param {string} data   — the data to sign
 * @param {string} secret — the secret key (e.g. JWT_SECRET)
 * @returns {string} hex digest (64 chars)
 *
 * @example
 * hmacSHA256(refreshToken, process.env.JWT_SECRET)
 */
function hmacSHA256(data, secret) {
  return createHmac('sha256', secret).update(String(data)).digest('hex');
}

/**
 * Timing-safe string comparison.
 *
 * Prevents timing attacks when comparing secrets.
 * Returns false immediately if lengths differ (length itself can leak info,
 * but that's acceptable for non-secret comparisons).
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function timingSafeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

module.exports = { hashSHA256, hmacSHA256, timingSafeCompare };
