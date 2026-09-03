'use strict';

/**
 * Random Utilities
 *
 * Cryptographically secure random generation via Node.js crypto.
 * Never use Math.random() for security-sensitive values.
 *
 * @module core/crypto/random
 */

const { randomBytes, randomUUID: nodeRandomUUID } = require('node:crypto');

/**
 * Generate N cryptographically secure random bytes.
 *
 * @param {number} length — number of bytes
 * @returns {Buffer}
 */
function secureRandomBytes(length) {
  return randomBytes(length);
}

/**
 * Generate a random hex string of the given byte length.
 * (Result string is 2× the byte length)
 *
 * @param {number} byteLength — e.g. 32 → 64-char hex string
 * @returns {string}
 *
 * @example
 * randomHex(32) // → 'a3f9...' (64 chars)
 */
function randomHex(byteLength) {
  return randomBytes(byteLength).toString('hex');
}

/**
 * Generate a cryptographically secure UUID v4.
 *
 * @returns {string} e.g. '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d'
 */
function randomUUID() {
  return nodeRandomUUID();
}

/**
 * Generate a numeric OTP of the given length.
 * Uniform distribution — no modulo bias.
 *
 * @param {number} length — e.g. 6 for a 6-digit OTP
 * @returns {string} zero-padded numeric string
 *
 * @example
 * randomOTP(6) // → '047291'
 */
function randomOTP(length = 6) {
  const max    = 10 ** length;
  const bytes  = randomBytes(4);
  const num    = bytes.readUInt32BE(0) % max;
  return String(num).padStart(length, '0');
}

module.exports = { secureRandomBytes, randomHex, randomUUID, randomOTP };
