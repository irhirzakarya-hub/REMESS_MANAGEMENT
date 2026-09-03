'use strict';

/**
 * @module modules/finance/models/BudgetLine
 */

const mongoose = require('mongoose');
const { timestampsPlugin, realtimeSyncPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const budgetLineSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    code: { type: String, required: true },
    intitule: { type: String, required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    budget_prevu: { type: Number, default: 0 },
    unite: { type: String, default: '' },
    nbre_unites: { type: Number, default: null },
    valeur_unitaire: { type: Number, default: null },
    depenses_reelles: { type: Number, default: 0 },
    recettes_reelles: { type: Number, default: 0 },
  },
  { collection: 'budgetlines' },
);

budgetLineSchema.plugin(timestampsPlugin);
budgetLineSchema.plugin(realtimeSyncPlugin, { entityName: 'BudgetLine' });
budgetLineSchema.plugin(paginatePlugin);
budgetLineSchema.plugin(autoIndexPlugin);

budgetLineSchema.index({ projectId: 1, code: 1 });

budgetLineSchema.statics.searchableFields = ['code', 'intitule'];

module.exports = mongoose.model('BudgetLine', budgetLineSchema);
