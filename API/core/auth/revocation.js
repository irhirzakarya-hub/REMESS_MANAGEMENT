'use strict';

/**
 * JTI Revocation Store — Redis-backed deny-list
 *
 * Access tokens are stateless JWTs — once issued we cannot physically
 * invalidate them. Instead we keep a deny-list of revoked `jti` values
 * in Redis and reject any token whose jti is present.
 *
 * Redis EX (expire) automatically deletes the entry when the token's
 * natural expiry passes — the deny-list stays bounded and requires no
 * manual cleanup.
 *
 * Fail-closed policy:
 *   If Redis is down, we reject the token (return true for isJtiRevoked)
 *   to ensure maximum security in a high-compliance enterprise environment.
 *
 * @module core/auth/revocation
 */

const redisClient = require('../db/redis');

// No longer need to lazy-load a Mongoose model
function configureRevocation(model) {
  // Kept for backward compatibility if called from models
}

/**
 * Add a JTI to the deny-list until its natural expiry.
 *
 * @param {string} jti       — JWT ID from the access token payload
 * @param {number} expUnixSec — JWT `exp` claim (seconds since epoch)
 * @returns {Promise<void>}
 */
async function revokeJti(jti, expUnixSec) {
  if (!jti || !expUnixSec) return;
  
  const now = Math.floor(Date.now() / 1000);
  const ttl = expUnixSec - now;
  
  if (ttl <= 0) return; // Already expired

  try {
    // Set in Redis with EX (expiration in seconds)
    await redisClient.set(`revoked_jti:${jti}`, '1', 'EX', ttl);
  } catch (err) {
    console.error('[core/auth/revocation] Failed to revoke JTI in Redis:', err.message);
    throw err;
  }
}

/**
 * Check if a JTI is in the deny-list.
 *
 * Fail-closed: returns true (revoked) if Redis check fails.
 *
 * @param {string|undefined} jti
 * @returns {Promise<boolean>}
 */
async function isJtiRevoked(jti) {
  if (!jti) return false;
  try {
    const hit = await redisClient.exists(`revoked_jti:${jti}`);
    return hit === 1;
  } catch (err) {
    console.error('[core/auth/revocation] Redis check failed. Fail-closed: denying token.', err.message);
    // Fail-closed: block request if we can't verify blacklist status
    return true;
  }
}

module.exports = { configureRevocation, revokeJti, isJtiRevoked };
