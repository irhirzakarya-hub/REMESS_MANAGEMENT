'use strict';

/**
 * @module modules/logs/models/ActionLog
 */

const mongoose = require('mongoose');
const { timestampsPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const actionLogSchema = new mongoose.Schema(
  {
    user    : { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    module  : {
      type: String,
      enum: ['PROJECTS', 'BUDGET_LINES', 'OPERATIONS', 'USERS', 'CATEGORIES', 'ATTACHMENTS', 'AUTH', 'SYSTEM'],
      required: true,
    },
    project : { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    action  : { type: String, enum: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'EXPORT', 'UPLOAD'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
    details : { type: mongoose.Schema.Types.Mixed, default: {} },
    changes : { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { collection: 'actionlogs' },
);

actionLogSchema.plugin(timestampsPlugin);
actionLogSchema.plugin(paginatePlugin);
actionLogSchema.plugin(autoIndexPlugin);

actionLogSchema.index({ user: 1, created_at: -1 });
actionLogSchema.index({ project: 1, created_at: -1 });
actionLogSchema.index({ module: 1, action: 1 });

actionLogSchema.statics.searchableFields = ['module', 'action'];

module.exports = mongoose.model('ActionLog', actionLogSchema);
