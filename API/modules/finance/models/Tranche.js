'use strict';

const mongoose = require('mongoose');
const { timestampsPlugin, realtimeSyncPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const trancheSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    libelle: { type: String, required: true },
    montant_total: { type: Number, required: true },
    statut: { type: String, enum: ['PREVUE', 'DEMANDEE', 'ENCAISSEE'], default: 'PREVUE' },
    date_prevue: { type: Date, default: null },
    date_encaissement: { type: Date, default: null },
    journalOperationId: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalOperation', default: null },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'tranches' }
);

trancheSchema.plugin(timestampsPlugin);
trancheSchema.plugin(realtimeSyncPlugin, { entityName: 'Tranche' });
trancheSchema.plugin(paginatePlugin);
trancheSchema.plugin(autoIndexPlugin);

module.exports = mongoose.model('Tranche', trancheSchema);
