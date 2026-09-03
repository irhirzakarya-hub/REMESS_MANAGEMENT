'use strict';

/**
 * Validation Middleware — Joi
 *
 * Validates req.body, req.params, or req.query against a Joi schema.
 * On failure, throws a ValidationError with the first offending field.
 *
 * @module core/middleware/validate.middleware
 *
 * @example
 * router.post('/login', validateBody(loginSchema), authController.login);
 * router.get('/users/:id', validateParams(userIdSchema), userController.getById);
 */

const { ValidationError } = require('../errors/types');

/**
 * Build a validation middleware for a given Joi schema and request source.
 *
 * @param {import('joi').ObjectSchema} schema
 * @param {'body'|'params'|'query'} source
 * @returns {Function} Express middleware
 */
function createValidator(schema, source) {
  return function validateRequest(req, res, next) {
    console.log('[DEBUG] validateRequest called. type of next:', typeof next);
    const { error, value } = schema.validate(req[source], {
      abortEarly  : true,   // stop at first error (fast feedback)
      allowUnknown: false,  // reject unknown fields
      stripUnknown: true,   // remove unknown fields from value
    });

    if (error) {
      const detail = error.details[0];
      const field  = detail.context?.label || detail.path?.join('.') || undefined;
      console.log('[DEBUG] Validation failed, calling next(err). typeof next:', typeof next);
      return next(new ValidationError(detail.message.replace(/['"]/g, ''), field));
    }

    // Replace with validated + stripped value
    req[source] = value;
    next();
  };
}

/**
 * Validate req.body.
 * @param {import('joi').ObjectSchema} schema
 */
const validateBody   = schema => createValidator(schema, 'body');

/**
 * Validate req.params.
 * @param {import('joi').ObjectSchema} schema
 */
const validateParams = schema => createValidator(schema, 'params');

/**
 * Validate req.query.
 * @param {import('joi').ObjectSchema} schema
 */
const validateQuery  = schema => createValidator(schema, 'query');

module.exports = { validateBody, validateParams, validateQuery };
