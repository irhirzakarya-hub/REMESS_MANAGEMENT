'use strict';

/**
 * Soft Delete Plugin — Mongoose
 *
 * Adds non-destructive deletion to any schema:
 *   - `is_deleted`  {Boolean} — filter flag
 *   - `deleted_at`  {Date}    — when it was deleted
 *   - `deleted_by`  {ObjectId} — who deleted it (optional)
 *   - `delete_reason` {String} — audit trail
 *
 * Adds instance methods: `softDelete(userId?, reason?)`, `restore()`
 * Adds static methods:   `Model.findNotDeleted(filter)`, `Model.findDeleted(filter)`
 *
 * Default queries are NOT modified — you must call `.findNotDeleted()` explicitly
 * (or add `schema.pre('find', ...)` yourself). This is intentional: some
 * controllers legitimately need to query deleted records (admin audit views).
 *
 * @module core/db/plugins/softDelete
 *
 * @example
 * mySchema.plugin(softDeletePlugin);
 *
 * // Usage:
 * await doc.softDelete(req.user._id, 'User requested account deletion');
 * await doc.restore();
 * const active = await MyModel.findNotDeleted({ status: 'active' });
 */

/**
 * @param {import('mongoose').Schema} schema
 */
function softDeletePlugin(schema) {
  schema.add({
    is_deleted   : { type: Boolean, default: false, index: true },
    deleted_at   : { type: Date },
    deleted_by   : { type: require('mongoose').Schema.Types.ObjectId, ref: 'User' },
    delete_reason: { type: String },
  });

  // ─── Instance methods ──────────────────────────────────────────────────────

  /**
   * Mark the document as deleted.
   * @param {string|ObjectId} [userId]  — who initiated the deletion
   * @param {string}          [reason]  — audit trail note
   */
  schema.methods.softDelete = async function (userId, reason) {
    this.is_deleted    = true;
    this.deleted_at    = new Date();
    if (userId) this.deleted_by    = userId;
    if (reason) this.delete_reason = reason;
    return this.save();
  };

  /**
   * Restore a soft-deleted document.
   */
  schema.methods.restore = async function () {
    this.is_deleted    = false;
    this.deleted_at    = undefined;
    this.deleted_by    = undefined;
    this.delete_reason = undefined;
    return this.save();
  };

  // ─── Static methods ────────────────────────────────────────────────────────

  /**
   * Query only non-deleted documents.
   * @param {Object} [filter={}]
   * @returns {Query}
   */
  schema.statics.findNotDeleted = function (filter = {}) {
    return this.find({ ...filter, is_deleted: { $ne: true } });
  };

  /**
   * Query only deleted documents (for admin/audit use).
   * @param {Object} [filter={}]
   * @returns {Query}
   */
  schema.statics.findDeleted = function (filter = {}) {
    return this.find({ ...filter, is_deleted: true });
  };

  /**
   * Count non-deleted documents.
   * @param {Object} [filter={}]
   * @returns {Query}
   */
  schema.statics.countNotDeleted = function (filter = {}) {
    return this.countDocuments({ ...filter, is_deleted: { $ne: true } });
  };
}

module.exports = { softDeletePlugin };
