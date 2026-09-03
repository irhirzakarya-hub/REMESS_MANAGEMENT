'use strict';

/**
 * AuthCredential Model
 *
 * Stores authentication credentials separately from user profile data.
 * Separation of concerns: User.js = who they are, AuthCredential = how they log in.
 *
 * Features:
 *   - bcrypt password hash (never stored plain)
 *   - Password history (prevents reuse of last N passwords)
 *   - Account lockout after N failed attempts
 *   - 2FA ready (method + secret + backup codes)
 *   - Multi-provider ready (local, google, apple...)
 *
 * @module modules/auth/models/AuthCredential
 */

const mongoose = require('mongoose');
const { hashPassword, verifyPassword, needsRehash, isPasswordInHistory } = require('../../../core/auth/password');
const { timestampsPlugin } = require('../../../core/db/plugins');

const MAX_PASSWORD_HISTORY = 5;

const authCredentialSchema = new mongoose.Schema(
  {
    user: {
      type    : mongoose.Schema.Types.ObjectId,
      ref     : 'User',
      required: true,
      index   : true,
    },
    provider: {
      type   : String,
      enum   : ['local', 'google', 'apple', 'github'],
      default: 'local',
    },

    // ─── Local provider ─────────────────────────────────────────────────
    password_hash         : { type: String },
    password_history      : { type: [String], default: [] }, // last N hashes
    last_password_change  : { type: Date },
    force_password_change : { type: Boolean, default: false },

    // ─── Account lockout ─────────────────────────────────────────────────
    failed_attempts: { type: Number, default: 0 },
    locked_until   : { type: Date },
    last_login_at  : { type: Date },

    // ─── 2FA (optional — disabled by default) ───────────────────────────
    two_factor_enabled: { type: Boolean, default: false },
    two_factor_method : { type: String, enum: ['app', 'sms', 'email'] },
    two_factor_secret : { type: String },          // encrypted TOTP secret
    two_factor_backup_codes: [
      {
        hash  : { type: String, required: true },
        used  : { type: Boolean, default: false },
        used_at: { type: Date },
      },
    ],

    // ─── OAuth fields ────────────────────────────────────────────────────
    oauth_access_token  : { type: String },  // encrypted
    oauth_refresh_token : { type: String },  // encrypted
    provider_id         : { type: String },  // external provider user ID
  },
  {
    collection: 'authcredentials',
    toJSON  : { virtuals: true },
    toObject: { virtuals: true },
  },
);

// ─── Indexes ─────────────────────────────────────────────────────────────────

authCredentialSchema.index({ user: 1, provider: 1 }, { unique: true });
authCredentialSchema.index({ provider_id: 1, provider: 1 });

// ─── Plugin ──────────────────────────────────────────────────────────────────

authCredentialSchema.plugin(timestampsPlugin);

// ─── Instance Methods ─────────────────────────────────────────────────────────

/**
 * Set a new password, updating history and clearing lockout.
 * @param {string} plain — new raw password
 */
authCredentialSchema.methods.setPassword = async function (plain) {
  // Rotate history before replacing
  if (this.password_hash) {
    this.password_history.push(this.password_hash);
    if (this.password_history.length > MAX_PASSWORD_HISTORY) {
      this.password_history = this.password_history.slice(-MAX_PASSWORD_HISTORY);
    }
  }
  this.password_hash          = await hashPassword(plain);
  this.last_password_change   = new Date();
  // A new password clears the lockout — recovery path is intentional
  this.failed_attempts        = 0;
  this.locked_until           = undefined;
  this.force_password_change  = false;
  await this.save();
};

/**
 * Verify a raw password against the stored hash.
 * @param {string} plain
 * @returns {Promise<boolean>}
 */
authCredentialSchema.methods.verifyPassword = function (plain) {
  if (this.provider !== 'local' || !this.password_hash) return Promise.resolve(false);
  return verifyPassword(plain, this.password_hash);
};

/**
 * Check if the stored hash was made with fewer rounds than current standard.
 * @returns {boolean}
 */
authCredentialSchema.methods.needsRehash = function () {
  return needsRehash(this.password_hash);
};

/**
 * Check if a password was previously used (history check).
 * @param {string} plain
 * @returns {Promise<boolean>}
 */
authCredentialSchema.methods.isPasswordInHistory = function (plain) {
  return isPasswordInHistory(plain, this.password_history);
};

/**
 * Returns true if the account is currently locked out.
 */
authCredentialSchema.methods.isLockedOut = function () {
  if (!this.locked_until) return false;
  if (this.locked_until > new Date()) return true;
  // Lock expired — clear asynchronously (fire-and-forget, non-blocking)
  AuthCredential.updateOne(
    { _id: this._id },
    { $set: { failed_attempts: 0 }, $unset: { locked_until: 1 } },
  ).exec().catch(() => {});
  return false;
};

/**
 * Seconds remaining on the lockout (for user-facing "try again in X minutes").
 * @returns {number}
 */
authCredentialSchema.methods.lockoutSecondsLeft = function () {
  if (!this.locked_until) return 0;
  return Math.max(0, Math.ceil((new Date(this.locked_until).getTime() - Date.now()) / 1000));
};

/**
 * Increment failed login counter. Lock account if threshold reached.
 */
authCredentialSchema.methods.incrementFailedAttempts = async function () {
  const maxAttempts     = parseInt(process.env.MAX_LOGIN_ATTEMPTS  || '5',  10);
  const lockoutDuration = parseInt(process.env.LOCKOUT_DURATION_SEC || '900', 10); // 15 min

  const updated = await AuthCredential.findByIdAndUpdate(
    this._id,
    { $inc: { failed_attempts: 1 } },
    { returnDocument: 'after' },
  );

  if (updated && updated.failed_attempts >= maxAttempts) {
    await AuthCredential.updateOne(
      { _id: this._id },
      { $set: { locked_until: new Date(Date.now() + lockoutDuration * 1000) } },
    );
  }
};

/**
 * Reset failed counter after successful login.
 */
authCredentialSchema.methods.resetFailedAttempts = async function () {
  await AuthCredential.updateOne(
    { _id: this._id },
    {
      $set  : { failed_attempts: 0, last_login_at: new Date() },
      $unset: { locked_until: 1 },
    },
  );
};

// ─── Export ───────────────────────────────────────────────────────────────────

const AuthCredential = mongoose.model('AuthCredential', authCredentialSchema);
module.exports = AuthCredential;
