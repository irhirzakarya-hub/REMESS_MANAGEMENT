'use strict';

/**
 * @module core/crypto
 * Public API — re-exports all crypto utilities.
 */

const { hashSHA256, hmacSHA256, timingSafeCompare } = require('./hashing');
const { encrypt, decrypt }                           = require('./encryption');
const { secureRandomBytes, randomHex, randomUUID, randomOTP } = require('./random');

module.exports = {
  // Hashing
  hashSHA256,
  hmacSHA256,
  timingSafeCompare,
  // Encryption
  encrypt,
  decrypt,
  // Random
  secureRandomBytes,
  randomHex,
  randomUUID,
  randomOTP,
};
