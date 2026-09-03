'use strict';

/**
 * beneficiary Model (beneficiary / Partenaire)
 *
 * Represents an external entity (donor, partner, etc.) that funds or supports projects.
 * One beneficiary can be linked to multiple projects.
 *
 * @module modules/beneficiaries/models/beneficiary
 */

const mongoose = require('mongoose');
const {
  timestampsPlugin,
  softDeletePlugin,
  realtimeSyncPlugin,
  paginatePlugin,
  autoIndexPlugin,
} = require('../../../core/db/plugins');

const beneficiarySchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['beneficiary', 'partenaire', 'autre'],
      default: 'beneficiary',
    },
    email: { type: String, trim: true, lowercase: true, default: '' },
    telephone: { type: String, trim: true, default: '' },
    adresse: { type: String, trim: true, default: '' },
    site_web: { type: String, trim: true, default: '' },
    logo: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    collection: 'beneficiaries',
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

beneficiarySchema.plugin(timestampsPlugin);
beneficiarySchema.plugin(softDeletePlugin);
beneficiarySchema.plugin(paginatePlugin);
beneficiarySchema.plugin(autoIndexPlugin);
beneficiarySchema.plugin(realtimeSyncPlugin, { entityName: 'Beneficiary' });
beneficiarySchema.index({ nom: 1 });

beneficiarySchema.statics.searchableFields = ['nom', 'email', 'telephone'];

module.exports = mongoose.model('Beneficiary', beneficiarySchema);
