'use strict';

/**
 * RefreshSession Model
 *
 * Tracks active refresh token sessions with rotation and theft detection.
 *
 * Key design decisions:
 *   - Stores HMAC(token, JWT_SECRET) — never the raw refresh token.
 *     DB breach ≠ session takeover.
 *   - Every session belongs to a `token_family` (UUID). When a token is
 *     rotated (refresh), the old hash is replaced with the new one.
 *     If an old (rotated) token is presented again → theft detected →
 *     entire family revoked immediately.
 *   - Fingerprint mismatch on refresh → logged (optional: reject).
 *   - TTL index auto-expires old sessions without a cron job.
 *
 * @module modules/auth/models/RefreshSession
 */

const mongoose   = require('mongoose');
const { randomUUID }    = require('../../../core/crypto/random');
const { hmacSHA256 }    = require('../../../core/crypto/hashing');
const { timestampsPlugin } = require('../../../core/db/plugins');

function getSecret() {
  return process.env.JWT_SECRET || '';
}

const refreshSessionSchema = new mongoose.Schema(
  {
    user: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'User',
      required: true,
    },
    token_hash  : { type: String },  // HMAC-SHA256 of the raw refresh token
    token_family: { type: String, required: true }, // UUID — links all rotations
    rotation_count: { type: Number, default: 0 },

    // Session metadata
    fingerprint     : { type: String },
    user_agent      : { type: String },
    ip_address      : { type: String },
    device_type     : { type: String },

    status: {
      type   : String,
      enum   : ['active', 'revoked', 'expired'],
      default: 'active',
    },
    expires_at     : { type: Date, required: true },
    revoked_at     : { type: Date },
    revoke_reason  : {
      type: String,
      enum: ['logout', 'logout_all', 'theft_detected', 'admin', 'password_change'],
    },
    last_activity_at: { type: Date },
  },
  {
    collection: 'refreshsessions',
    toJSON  : { virtuals: true },
    toObject: { virtuals: true },
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

refreshSessionSchema.index({ user: 1, status: 1 });
refreshSessionSchema.index({ token_hash: 1 }, { unique: true, sparse: true });
refreshSessionSchema.index({ token_family: 1 });
refreshSessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 }); // TTL

// ─── Plugin ───────────────────────────────────────────────────────────────────

refreshSessionSchema.plugin(timestampsPlugin);

// ─── Statics ──────────────────────────────────────────────────────────────────

/**
 * Create a new session on login.
 *
 * @param {ObjectId} userId
 * @param {string}   refreshToken — raw token (will be hashed before storage)
 * @param {Object}   meta — { fingerprint, userAgent, ip, deviceType }
 * @param {Date}     expiresAt
 * @returns {Promise<Object>}
 */
refreshSessionSchema.statics.createSession = function (userId, refreshToken, meta, expiresAt) {
  return this.create({
    user           : userId,
    token_hash     : hmacSHA256(refreshToken, getSecret()),
    token_family   : randomUUID(),
    rotation_count : 0,
    fingerprint    : meta.fingerprint,
    user_agent     : meta.userAgent,
    ip_address     : meta.ip,
    device_type    : meta.deviceType,
    status         : 'active',
    expires_at     : expiresAt,
    last_activity_at: new Date(),
  });
};

/**
 * Find an active session by refresh token hash.
 *
 * @param {string} hashedToken — HMAC of the raw token
 * @returns {Promise<Object|null>}
 */
refreshSessionSchema.statics.findByHash = function (hashedToken) {
  return this.findOne({ token_hash: hashedToken, status: 'active' });
};

/**
 * Rotate: replace old token hash with new one, increment rotation_count.
 *
 * @param {ObjectId} sessionId
 * @param {string}   newRefreshToken — raw new token
 * @returns {Promise<Object|null>}
 */
refreshSessionSchema.statics.rotateToken = function (sessionId, newRefreshToken) {
  return this.findByIdAndUpdate(
    sessionId,
    {
      $set: {
        token_hash      : hmacSHA256(newRefreshToken, getSecret()),
        last_activity_at: new Date(),
      },
      $inc: { rotation_count: 1 },
    },
    { returnDocument: 'after' },
  );
};

/**
 * Revoke all sessions in a family (theft detection).
 *
 * @param {string} family
 * @param {string} reason
 */
refreshSessionSchema.statics.revokeByFamily = function (family, reason) {
  return this.updateMany(
    { token_family: family, status: 'active' },
    { $set: { status: 'revoked', revoked_at: new Date(), revoke_reason: reason } },
  );
};

/**
 * Revoke the session for a specific token hash (single logout).
 *
 * @param {string} hashedToken
 * @param {string} reason
 */
refreshSessionSchema.statics.revokeByHash = function (hashedToken, reason) {
  return this.findOneAndUpdate(
    { token_hash: hashedToken },
    { $set: { status: 'revoked', revoked_at: new Date(), revoke_reason: reason } },
  );
};

/**
 * Revoke ALL active sessions for a user (logout-all).
 *
 * @param {ObjectId} userId
 * @param {string}   reason
 */
refreshSessionSchema.statics.revokeAllByUser = function (userId, reason) {
  return this.updateMany(
    { user: userId, status: 'active' },
    { $set: { status: 'revoked', revoked_at: new Date(), revoke_reason: reason } },
  );
};

/**
 * List all active sessions for a user (for "manage sessions" UI).
 *
 * @param {ObjectId} userId
 */
refreshSessionSchema.statics.findActiveByUser = function (userId) {
  return this.find({ user: userId, status: 'active' }).sort({ last_activity_at: -1 });
};

// ─── Export ───────────────────────────────────────────────────────────────────

const RefreshSession = mongoose.model('RefreshSession', refreshSessionSchema);
module.exports = RefreshSession;
