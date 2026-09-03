'use strict';

const mongoose = require('mongoose');
const { timestampsPlugin, realtimeSyncPlugin, paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const trancheAllocationSchema = new mongoose.Schema(
  {
    trancheId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tranche', required: true, index: true },
    ligneBudgetaireId: { type: mongoose.Schema.Types.ObjectId, ref: 'BudgetLine', required: true, index: true },
    montant: { type: Number, required: true },
    pourcentage: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'trancheallocations' }
);

trancheAllocationSchema.plugin(timestampsPlugin);
trancheAllocationSchema.plugin(realtimeSyncPlugin, { entityName: 'TrancheAllocation' });
trancheAllocationSchema.plugin(paginatePlugin);
trancheAllocationSchema.plugin(autoIndexPlugin);

module.exports = mongoose.model('TrancheAllocation', trancheAllocationSchema);
