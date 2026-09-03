'use strict';

/**
 * Encryption Utilities — AES-256-GCM
 *
 * Symmetric encryption for sensitive fields (OAuth tokens, 2FA secrets...).
 * Uses AES-256-GCM for authenticated encryption (confidentiality + integrity).
 *
 * Format stored: `iv:authTag:ciphertext` (all hex-encoded)
 *
 * @module core/crypto/encryption
 */

const {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} = require('node:crypto');

const ALGORITHM  = 'aes-256-gcm';
const IV_LENGTH  = 16; // bytes
const TAG_LENGTH = 16; // bytes

/**
 * Encrypt a plaintext string.
 *
 * @param {string} plaintext — the data to encrypt
 * @param {string} keyHex    — 64-char hex string (32 bytes)
 * @returns {string} encrypted payload: `iv:tag:ciphertext`
 * @throws {Error} if key is wrong length
 *
 * @example
 * const encrypted = encrypt(oauthToken, process.env.ENCRYPTION_KEY);
 */
function encrypt(plaintext, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('[core/crypto] Encryption key must be 64 hex chars (32 bytes)');
  }
  const iv     = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
  ciphertext    += cipher.final('hex');

  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${ciphertext}`;
}

/**
 * Decrypt a previously encrypted payload.
 *
 * @param {string} encryptedStr — `iv:tag:ciphertext`
 * @param {string} keyHex       — same 64-char hex key used to encrypt
 * @returns {string} original plaintext
 * @throws {Error} if format is invalid or decryption fails (GCM auth error)
 *
 * @example
 * const token = decrypt(user.oauth_token_encrypted, process.env.ENCRYPTION_KEY);
 */
function decrypt(encryptedStr, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('[core/crypto] Encryption key must be 64 hex chars (32 bytes)');
  }

  const parts = encryptedStr.split(':');
  if (parts.length !== 3) {
    throw new Error('[core/crypto] Invalid encrypted format — expected iv:tag:ciphertext');
  }

  const [ivHex, tagHex, ciphertext] = parts;
  const iv  = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');

  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new Error('[core/crypto] Invalid IV or auth tag length');
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  let decrypted  = decipher.update(ciphertext, 'hex', 'utf8');
  decrypted     += decipher.final('utf8');

  return decrypted;
}

module.exports = { encrypt, decrypt };
