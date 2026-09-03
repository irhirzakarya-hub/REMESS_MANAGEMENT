'use strict';

/**
 * @module modules/finance/models/BudgetTransfer
 */

const mongoose = require('mongoose');
const { timestampsPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const budgetTransferSchema = new mongoose.Schema(
  {
    projectId        : { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    sourceLineId     : { type: mongoose.Schema.Types.ObjectId, ref: 'BudgetLine', required: true },
    destinationLineId: { type: mongoose.Schema.Types.ObjectId, ref: 'BudgetLine', required: true },
    amount           : { type: Number, required: true, min: 0.01 },
    percentage       : { type: Number, default: null },
    transferMode     : { type: String, enum: ['amount', 'percentage'], default: 'amount' },
    reason           : { type: String, default: '' },
    createdBy        : { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'budgettransfers' },
);

budgetTransferSchema.plugin(timestampsPlugin);
budgetTransferSchema.plugin(paginatePlugin);
budgetTransferSchema.plugin(autoIndexPlugin);

budgetTransferSchema.statics.searchableFields = ['reason'];

module.exports = mongoose.model('BudgetTransfer', budgetTransferSchema);
