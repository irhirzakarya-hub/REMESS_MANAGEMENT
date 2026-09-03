'use strict';

/** @module core/errors */
const types   = require('./types');
const handler = require('./handler');
module.exports = { ...types, ...handler };
