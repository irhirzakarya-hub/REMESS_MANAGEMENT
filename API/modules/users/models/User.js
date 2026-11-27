'use strict';

/**
 * User Model
 *
 * Stores user profile data — who they are, not how they log in.
 * Authentication credentials are in AuthCredential model.
 *
 * @module modules/users/models/User
 */

const mongoose = require('mongoose');
const { timestampsPlugin, softDeletePlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type    : String,
      required: [true, 'Full name is required'],
      trim    : true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
      index    : true,
    },
    email: {
      type    : String,
      required: [true, 'Email is required'],
      unique  : true,
      lowercase: true,
      trim    : true,
      index   : true,
    },
    phone      : { type: String, trim: true },
    language   : { type: String, enum: ['en', 'fr', 'ar'], default: 'fr' },
    role       : { type: String, enum: ['owner', 'admin'], default: 'admin' },
    status     : { type: String, enum: ['active', 'blocked'], default: 'active' },
    description: { type: String, default: '', maxlength: 500 },
    permissions: [{ type: String }], // granular permissions (e.g. 'finance:read')
    hasFullProjectAccess: { type: Boolean, default: true },
    allowedProjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
    is_enabled : { type: Boolean, default: true },

    // Audit
    last_login_at : { type: Date },
    last_seen_at  : { type: Date },
  },
  {
    collection: 'users',
    toJSON  : { virtuals: true },
    toObject: { virtuals: true },
  },
);

// ─── Plugins ──────────────────────────────────────────────────────────────────

userSchema.plugin(timestampsPlugin);
userSchema.plugin(softDeletePlugin);
userSchema.plugin(paginatePlugin);
userSchema.plugin(autoIndexPlugin);

userSchema.statics.searchableFields = ['fullName', 'email', 'phone'];

// ─── Virtuals ─────────────────────────────────────────────────────────────────

userSchema.virtual('roles').get(function () {
  return this.role ? [this.role] : [];
});

// ─── Instance methods ─────────────────────────────────────────────────────────

/**
 * Return a safe public profile (no sensitive fields).
 */
userSchema.methods.toProfile = function () {
  return {
    id         : this._id,
    fullName   : this.fullName,
    email      : this.email,
    phone      : this.phone,
    language   : this.language,
    role       : this.role,
    permissions: this.permissions,
    hasFullProjectAccess: this.hasFullProjectAccess,
    allowedProjects: this.allowedProjects,
    status     : this.status,
    created_at : this.created_at,
  };
};

// ─── Export ───────────────────────────────────────────────────────────────────

const User = mongoose.model('User', userSchema);
module.exports = User;
