'use strict';

const Joi = require('joi');

const beneficiarieschema = Joi.object({
  nom      : Joi.string().trim().required(),
  type     : Joi.string().valid('beneficiary', 'partenaire', 'autre').default('beneficiary'),
  email    : Joi.string().trim().email().allow('', null),
  telephone: Joi.string().trim().allow('', null),
  adresse  : Joi.string().trim().allow('', null),
  site_web : Joi.string().trim().uri().allow('', null),
  logo     : Joi.string().trim().allow('', null),
  notes    : Joi.string().allow('', null),
});

const updatebeneficiarieschema = Joi.object({
  nom      : Joi.string().trim(),
  type     : Joi.string().valid('beneficiary', 'partenaire', 'autre'),
  email    : Joi.string().trim().email().allow('', null),
  telephone: Joi.string().trim().allow('', null),
  adresse  : Joi.string().trim().allow('', null),
  site_web : Joi.string().trim().uri().allow('', null),
  logo     : Joi.string().trim().allow('', null),
  notes    : Joi.string().allow('', null),
});

module.exports = { beneficiarieschema, updatebeneficiarieschema };
