'use strict';

const Joi = require('joi');

const beneficiarieschema = Joi.object({
  nom      : Joi.string().trim().required(),
  email    : Joi.string().trim().email().allow('', null),
  telephone: Joi.string().trim().allow('', null),
  adresse  : Joi.string().trim().allow('', null),
  site_web : Joi.string().trim().uri().allow('', null),
  logo     : Joi.string().trim().allow('', null),
  notes    : Joi.string().allow('', null),
});

const updatebeneficiarieschema = Joi.object({
  nom      : Joi.string().trim(),
  email    : Joi.string().trim().email().allow('', null),
  telephone: Joi.string().trim().allow('', null),
  adresse  : Joi.string().trim().allow('', null),
  site_web : Joi.string().trim().uri().allow('', null),
  logo     : Joi.string().trim().allow('', null),
  notes    : Joi.string().allow('', null),
});

module.exports = { beneficiarieschema, updatebeneficiarieschema };
