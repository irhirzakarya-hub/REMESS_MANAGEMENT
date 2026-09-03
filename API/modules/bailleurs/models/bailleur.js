'use strict';

/**
 * bailleur Model (Bailleur / Partenaire)
 *
 * Represents an external entity (donor, partner, etc.) that funds or supports projects.
 * One bailleur can be linked to multiple projects.
 *
 * @module modules/Bailleurs/models/bailleur
 */

const mongoose = require('mongoose');
const {
  timestampsPlugin,
  softDeletePlugin,
  realtimeSyncPlugin,
  paginatePlugin,
  autoIndexPlugin,
} = require('../../../core/db/plugins');

const bailleurSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['bailleur', 'partenaire', 'autre'],
      default: 'bailleur',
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
    collection: 'bailleurs',
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

bailleurSchema.plugin(timestampsPlugin);
bailleurSchema.plugin(softDeletePlugin);
bailleurSchema.plugin(paginatePlugin);
bailleurSchema.plugin(autoIndexPlugin);
bailleurSchema.plugin(realtimeSyncPlugin, { entityName: 'bailleur' });
bailleurSchema.index({ nom: 1 });

bailleurSchema.statics.searchableFields = ['nom', 'email', 'telephone'];

module.exports = mongoose.model('bailleur', bailleurSchema);
