'use strict';

/** @module core/response */
const { responseSenderMiddleware, successEnvelope, errorEnvelope } = require('./sender');
module.exports = { responseSenderMiddleware, successEnvelope, errorEnvelope };
