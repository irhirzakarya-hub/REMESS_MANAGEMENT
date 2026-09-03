'use strict';

/**
 * @module modules/finance/models/JournalOperation
 */

const mongoose = require('mongoose');
const { timestampsPlugin, realtimeSyncPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const journalOperationSchema = new mongoose.Schema(
  {
    projectId          : { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    bankAccountId      : { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null, index: true },
    numero_operation   : { type: String, required: true },
    date               : { type: Date, required: true, default: Date.now },
    journalType        : { type: String, enum: ['BANQUE', 'CAISSE'], required: true, index: true },
    libelle            : { type: String, required: true },
    debit              : { type: Number, default: 0 },
    credit             : { type: Number, default: 0 },
    ligne_budgetaire_id: { type: mongoose.Schema.Types.ObjectId, ref: 'BudgetLine', index: true },
    source_financement : { type: String, enum: ['BUDGET_OFFICIEL', 'FINANCEMENT_EXTERNE'], default: 'BUDGET_OFFICIEL' },
    tranche_group_id   : { type: String, default: null },
    code_imputation    : { type: String, default: '' },
    numero_piece       : { type: String, default: '' },
    date_piece         : { type: Date, default: null },
    beneficiaire       : { type: String, default: '' },
    date_paiement      : { type: Date, default: null },
    modalite_paiement  : { type: String, default: '' },
    numero_cheque      : { type: String, default: '' },
    statut             : { type: String, enum: ['en_attente', 'valide', 'rejete'], default: 'valide' },
    attachments: [{
      fileId     : { type: mongoose.Schema.Types.ObjectId },
      filename   : { type: String },
      contentType: { type: String },
      uploadedAt : { type: Date, default: Date.now },
    }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'journaloperations' },
);

journalOperationSchema.plugin(timestampsPlugin);
journalOperationSchema.plugin(realtimeSyncPlugin, { entityName: 'Operation' });
journalOperationSchema.plugin(paginatePlugin);
journalOperationSchema.plugin(autoIndexPlugin);

journalOperationSchema.index({ projectId: 1, date: -1 });

journalOperationSchema.statics.searchableFields = ['numero_operation', 'libelle', 'beneficiaire', 'code_imputation'];

module.exports = mongoose.model('JournalOperation', journalOperationSchema);
