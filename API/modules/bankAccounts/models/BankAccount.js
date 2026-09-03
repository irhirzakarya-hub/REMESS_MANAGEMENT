'use strict';

/**
 * BankAccount Model
 *
 * Represents a bank account that holds funds.
 * Projects can be linked to multiple bank accounts, and a bank account can be linked to multiple projects.
 *
 * @module modules/bankAccounts/models/BankAccount
 */

const mongoose = require('mongoose');
const {
  timestampsPlugin,
  softDeletePlugin,
  realtimeSyncPlugin,
  paginatePlugin,
  autoIndexPlugin,
} = require('../../../core/db/plugins');

const bankAccountSchema = new mongoose.Schema(
  {
    nom: {
      type    : String,
      required: true,
      trim    : true,
      index   : true,
    },
    banque: {
      type    : String,
      required: true,
      trim    : true,
      index   : true,
    },
    rib: {
      type    : String,
      required: true,
      unique  : true,
      trim    : true,
    },
    devise: {
      type   : String,
      default: 'MAD',
      trim   : true,
    },
    solde_initial: {
      type   : Number,
      default: 0,
    },
    notes: {
      type   : String,
      default: '',
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    collection: 'bankaccounts',
    toJSON    : { virtuals: true },
    toObject  : { virtuals: true },
  },
);

bankAccountSchema.plugin(timestampsPlugin);
bankAccountSchema.plugin(softDeletePlugin);
bankAccountSchema.plugin(realtimeSyncPlugin, { entityName: 'BankAccount' });
bankAccountSchema.plugin(paginatePlugin);
bankAccountSchema.plugin(autoIndexPlugin);

bankAccountSchema.statics.searchableFields = ['nom', 'banque', 'rib'];

module.exports = mongoose.model('BankAccount', bankAccountSchema);
