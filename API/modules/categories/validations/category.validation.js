'use strict';

const Joi = require('joi');

const categorySchema = Joi.object({
  name       : Joi.string().trim().required(),
  description: Joi.string().trim().allow(''),
});

module.exports = { categorySchema };
