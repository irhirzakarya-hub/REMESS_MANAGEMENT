'use strict';

const Joi = require('joi');

const bailleurSchema = Joi.object({
  nom      : Joi.string().trim().required(),
  type     : Joi.string().valid('bailleur', 'partenaire', 'autre').default('bailleur'),
  email    : Joi.string().trim().email().allow('', null),
  telephone: Joi.string().trim().allow('', null),
  adresse  : Joi.string().trim().allow('', null),
  site_web : Joi.string().trim().uri().allow('', null),
  logo     : Joi.string().trim().allow('', null),
  notes    : Joi.string().allow('', null),
});

const updatebailleurSchema = Joi.object({
  nom      : Joi.string().trim(),
  type     : Joi.string().valid('bailleur', 'partenaire', 'autre'),
  email    : Joi.string().trim().email().allow('', null),
  telephone: Joi.string().trim().allow('', null),
  adresse  : Joi.string().trim().allow('', null),
  site_web : Joi.string().trim().uri().allow('', null),
  logo     : Joi.string().trim().allow('', null),
  notes    : Joi.string().allow('', null),
});

module.exports = { bailleurSchema, updatebailleurSchema };
