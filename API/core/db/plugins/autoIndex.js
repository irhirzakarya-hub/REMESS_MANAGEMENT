'use strict';

/**
 * AutoIndex Plugin — Mongoose
 *
 * Automatically adds indexes to common fields like created_at, updated_at, deleted_at,
 * ensuring consistent performance for common queries and sorts across all models.
 *
 * @module core/db/plugins/autoIndex
 */

/**
 * @param {import('mongoose').Schema} schema
 */
function autoIndexPlugin(schema) {
  // If the schema has created_at, add an index
  if (schema.path('created_at')) {
    schema.index({ created_at: -1 });
  }
  
  // If the schema has updated_at, add an index
  if (schema.path('updated_at')) {
    schema.index({ updated_at: -1 });
  }

  // If the schema has deleted_at (from softDeletePlugin), add an index
  if (schema.path('deleted_at')) {
    schema.index({ deleted_at: 1 });
  }
}

module.exports = { autoIndexPlugin };
