'use strict';

/**
 * Auth Validation Schemas — Joi
 *
 * @module modules/auth/auth.validation
 */

const Joi = require('joi');

const passwordSchema = Joi.string()
  .min(8)
  .max(128)
  .pattern(/[A-Z]/, 'uppercase')
  .pattern(/[a-z]/, 'lowercase')
  .pattern(/[0-9]/, 'number')
  .messages({
    'string.min'    : 'Password must be at least 8 characters',
    'string.pattern.name': 'Password must contain at least one {{#name}} character',
  });

const registerSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required()
    .messages({ 'any.required': 'Full name is required' }),
  email   : Joi.string().trim().email().lowercase().required()
    .messages({ 'string.email': 'Please enter a valid email address' }),
  password: passwordSchema.required(),
  role    : Joi.string().valid('owner', 'admin').default('admin'),
});

const loginSchema = Joi.object({
  email   : Joi.string().trim().email().lowercase().required(),
  password: Joi.string().required()
    .messages({ 'any.required': 'Password is required' }),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required()
    .messages({ 'any.required': 'Refresh token is required' }),
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string().optional(),
});

module.exports = { registerSchema, loginSchema, refreshTokenSchema, logoutSchema };
