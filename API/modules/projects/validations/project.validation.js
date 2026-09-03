'use strict';

const Joi = require('joi');

const projectSchema = Joi.object({
  nom                : Joi.string().trim().required(),
  description        : Joi.string().trim().allow(''),
  bailleur           : Joi.string().trim().allow(''),
  date_debut         : Joi.date().iso().allow(null, ''),
  date_fin           : Joi.date().iso().allow(null, ''),
  devise             : Joi.string().trim().default('MAD'),
  budget_conventionne: Joi.number().min(0).default(0),
  numero_convention  : Joi.string().trim().allow(''),
  statut             : Joi.string().valid('planifié', 'en cours', 'clôturé', 'suspendu').default('planifié'),
  beneficiaires      : Joi.array().items(Joi.string().hex().length(24)).optional(),
  bankAccount        : Joi.string().hex().length(24).allow(null, '').default(null),
});

const updateProjectSchema = Joi.object({
  nom                : Joi.string().trim(),
  description        : Joi.string().trim().allow(''),
  bailleur           : Joi.string().trim().allow(''),
  date_debut         : Joi.date().iso().allow(null, ''),
  date_fin           : Joi.date().iso().allow(null, ''),
  devise             : Joi.string().trim(),
  budget_conventionne: Joi.number().min(0),
  numero_convention  : Joi.string().trim().allow(''),
  statut             : Joi.string().valid('planifié', 'en cours', 'clôturé', 'suspendu'),
  beneficiaires      : Joi.array().items(Joi.string().hex().length(24)).optional(),
  bankAccount        : Joi.string().hex().length(24).allow(null, ''),
});

module.exports = { projectSchema, updateProjectSchema };
