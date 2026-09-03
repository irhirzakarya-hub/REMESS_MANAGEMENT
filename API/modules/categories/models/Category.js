'use strict';

/**
 * @module modules/categories/models/Category
 */

const mongoose = require('mongoose');
const { timestampsPlugin, realtimeSyncPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const categorySchema = new mongoose.Schema(
  {
    name       : { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    createdBy  : { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'categories' },
);

categorySchema.plugin(timestampsPlugin);
categorySchema.plugin(realtimeSyncPlugin, { entityName: 'Category' });
categorySchema.plugin(paginatePlugin);
categorySchema.plugin(autoIndexPlugin);

categorySchema.statics.searchableFields = ['name', 'description'];

module.exports = mongoose.model('Category', categorySchema);
