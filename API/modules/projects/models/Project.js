'use strict';

/**
 * @module modules/projects/models/Project
 */

const mongoose = require('mongoose');
const { timestampsPlugin, softDeletePlugin, paginatePlugin, realtimeSyncPlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const projectSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, index: true },
    description: { type: String, default: '' },
    bailleur: { type: String, index: true },
    date_debut: { type: Date },
    date_fin: { type: Date },
    devise: { type: String, default: 'MAD' },
    budget_conventionne: { type: Number, default: 0 },
    numero_convention: { type: String },
    statut: {
      type: String,
      enum: ['planifié', 'en cours', 'clôturé', 'suspendu'],
      default: 'planifié',
    },
    beneficiaires: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Beneficiary' }],
    bankAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null },
    solde_initial_du_compte: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'projects', toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

projectSchema.plugin(timestampsPlugin);
projectSchema.plugin(softDeletePlugin);
projectSchema.plugin(paginatePlugin);
projectSchema.plugin(realtimeSyncPlugin, { entityName: 'Project' });
projectSchema.plugin(autoIndexPlugin);

projectSchema.index({ statut: 1 });

projectSchema.statics.searchableFields = ['nom', 'bailleur', 'numero_convention'];

module.exports = mongoose.model('Project', projectSchema);
