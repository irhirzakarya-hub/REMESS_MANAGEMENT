'use strict';

/**
 * Pagination Plugin — Mongoose
 *
 * Adds a `paginate(filter, options)` static method to any schema.
 * Returns documents + standardised pagination meta.
 *
 * No external dependency — pure Mongoose, fully controlled.
 * Supports: page/limit offset, sorting, field selection, population.
 *
 * @module core/db/plugins/paginate
 *
 * @example
 * mySchema.plugin(paginatePlugin);
 *
 * // Usage:
 * const result = await MyModel.paginate(
 *   { status: 'active' },
 *   { page: 2, limit: 20, sort: { created_at: -1 }, select: 'name email' }
 * );
 * // result → { docs, meta: { page, limit, total, totalPages, hasNext, hasPrev } }
 */

const DEFAULT_LIMIT = 20;
const MAX_LIMIT     = 100;

/**
 * @param {import('mongoose').Schema} schema
 */
function paginatePlugin(schema) {
  /**
   * Paginate a collection.
   *
   * @param {Object} [filter={}]
   * @param {Object} [options={}]
   * @param {number} [options.page=1]
   * @param {number} [options.limit=20]
   * @param {Object} [options.sort={ created_at: -1 }]
   * @param {string} [options.select]         — space-separated field names
   * @param {string|string[]} [options.populate]
   * @param {boolean} [options.lean=false]
   * @param {string} [options.search]         — search query string
   * @returns {Promise<{ docs: Array, meta: Object }>}
   */
  schema.statics.paginate = async function (filter = {}, options = {}) {
    // Automatic Full-Text Search via Regex
    const searchableFields = this.searchableFields || (this.schema && this.schema.statics.searchableFields) || [];
    if (options.search && searchableFields.length > 0) {
      const searchRegex = new RegExp(options.search, 'i');
      const searchConditions = searchableFields.map(field => ({ [field]: searchRegex }));
      
      if (filter.$or) {
        // If filter already has $or, wrap them in $and to avoid overriding
        filter.$and = filter.$and || [];
        filter.$and.push({ $or: filter.$or });
        filter.$and.push({ $or: searchConditions });
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }
    
    console.log('[PAGINATE DEBUG] Filter:', JSON.stringify(filter), 'Search Options:', options.search, 'SearchableFields:', searchableFields);

    const page  = Math.max(1, parseInt(options.page  || 1,  10));
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(options.limit || DEFAULT_LIMIT, 10)));
    const skip  = (page - 1) * limit;
    const sort  = options.sort || { created_at: -1 };

    let query = this.find(filter).sort(sort).skip(skip).limit(limit);

    if (options.select)   query = query.select(options.select);
    if (options.populate) query = query.populate(options.populate);
    if (options.lean)     query = query.lean();

    const [docs, total] = await Promise.all([
      query.exec(),
      this.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      docs,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  };
}

module.exports = { paginatePlugin, DEFAULT_LIMIT, MAX_LIMIT };
