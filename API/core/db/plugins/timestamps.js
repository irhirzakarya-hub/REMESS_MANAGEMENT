'use strict';

/**
 * Timestamps Plugin — Mongoose
 *
 * Adds `created_at` and `updated_at` to every schema as ISO Date fields.
 * Uses snake_case to stay consistent with the rest of the schema naming.
 *
 * Replaces Mongoose's built-in `{ timestamps: true }` option so that
 * all models use the same field names (`created_at` not `createdAt`).
 *
 * @module core/db/plugins/timestamps
 *
 * @example
 * const { timestampsPlugin } = require('../../core/db/plugins');
 * mySchema.plugin(timestampsPlugin);
 */

/**
 * @param {import('mongoose').Schema} schema
 */
function timestampsPlugin(schema) {
  schema.add({
    created_at: { type: Date, default: () => new Date() },
    updated_at: { type: Date, default: () => new Date() },
  });

  schema.pre('save', function () {
    this.updated_at = new Date();
    if (this.isNew) this.created_at = new Date();
  });

  // Handle findOneAndUpdate, updateOne, updateMany
  const updateHook = function () {
    this.set({ updated_at: new Date() });
  };

  schema.pre('findOneAndUpdate', updateHook);
  schema.pre('updateOne', updateHook);
  schema.pre('updateMany', updateHook);
}

module.exports = { timestampsPlugin };
