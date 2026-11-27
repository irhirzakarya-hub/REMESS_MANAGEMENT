'use strict';

const Joi = require('joi');

const createUserSchema = Joi.object({
  fullName   : Joi.string().trim().min(2).max(100).required(),
  email      : Joi.string().trim().email().lowercase().required(),
  password   : Joi.string().min(8).required(),
  phone      : Joi.string().trim().allow(''),
  role       : Joi.string().valid('owner', 'admin').default('admin'),
  status     : Joi.string().valid('active', 'blocked').default('active'),
  description: Joi.string().allow(''),
  permissions: Joi.array().items(Joi.string()).default([]),
  hasFullProjectAccess: Joi.boolean().default(true),
  allowedProjects: Joi.array().items(Joi.string().hex().length(24)).default([]),
});

const updateUserSchema = Joi.object({
  fullName   : Joi.string().trim().min(2).max(100),
  phone      : Joi.string().trim().allow(''),
  role       : Joi.string().valid('owner', 'admin'),
  status     : Joi.string().valid('active', 'blocked'),
  description: Joi.string().allow(''),
  permissions: Joi.array().items(Joi.string()),
  password   : Joi.string().min(8).allow(''),
  hasFullProjectAccess: Joi.boolean(),
  allowedProjects: Joi.array().items(Joi.string().hex().length(24)),
});

module.exports = { createUserSchema, updateUserSchema };
