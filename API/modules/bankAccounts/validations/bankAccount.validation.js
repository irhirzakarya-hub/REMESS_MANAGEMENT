'use strict';

const Joi = require('joi');

const bankAccountSchema = Joi.object({
  nom          : Joi.string().trim().required(),
  banque       : Joi.string().trim().required(),
  rib          : Joi.string().trim().required(),
  devise       : Joi.string().trim().default('MAD'),
  solde_initial: Joi.number().default(0),
  notes        : Joi.string().allow('', null),
});

const updateBankAccountSchema = Joi.object({
  nom          : Joi.string().trim(),
  banque       : Joi.string().trim(),
  rib          : Joi.string().trim(),
  devise       : Joi.string().trim(),
  solde_initial: Joi.number(),
  notes        : Joi.string().allow('', null),
});

module.exports = { bankAccountSchema, updateBankAccountSchema };
