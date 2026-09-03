'use strict';

/**
 * Password Utilities
 *
 * bcrypt hashing and verification with automatic rehash detection.
 * Salt rounds configurable via environment; defaults to 12.
 *
 * Why 12 rounds? At 12 rounds bcrypt takes ~250ms per hash on modern hardware.
 * That's slow enough to deter brute-force but fast enough for normal logins.
 * Increase to 13-14 for higher-security environments at the cost of latency.
 *
 * @module core/auth/password
 */

const bcrypt = require('bcryptjs');

const SALT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);
const REHASH_THRESHOLD = 10; // rehash if stored rounds < this (security upgrade path)

/**
 * Hash a plaintext password.
 *
 * @param {string} plain — raw password from user input
 * @returns {Promise<string>} bcrypt hash
 *
 * @example
 * const hash = await hashPassword('MySecurePass123!');
 */
async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/**
 * Verify a plaintext password against a bcrypt hash.
 *
 * @param {string} plain — raw input
 * @param {string} hash  — stored bcrypt hash
 * @returns {Promise<boolean>}
 */
async function verifyPassword(plain, hash) {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}

/**
 * Check if a hash was created with fewer rounds than the current standard.
 *
 * Used to transparently upgrade old hashes on next successful login.
 *
 * @param {string} hash — stored bcrypt hash
 * @returns {boolean} true if the hash should be rehashed
 *
 * @example
 * if (needsRehash(credential.password_hash)) {
 *   credential.password_hash = await hashPassword(plain);
 *   await credential.save();
 * }
 */
function needsRehash(hash) {
  if (!hash) return true;
  const rounds = bcrypt.getRounds(hash);
  return rounds < REHASH_THRESHOLD;
}

/**
 * Check if a plaintext password appears in a list of historical hashes.
 * Used to prevent password reuse.
 *
 * @param {string}   plain   — raw input
 * @param {string[]} history — array of bcrypt hashes
 * @returns {Promise<boolean>} true if the password was previously used
 */
async function isPasswordInHistory(plain, history = []) {
  if (!history.length) return false;
  const checks = history.map(h => bcrypt.compare(plain, h));
  const results = await Promise.all(checks);
  return results.some(Boolean);
}

module.exports = { hashPassword, verifyPassword, needsRehash, isPasswordInHistory };
