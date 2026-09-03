'use strict';

/** @module core/security */
const { sanitizeMiddleware, sanitizeObject, sanitizeValue } = require('./sanitize');
const { buildFingerprint, extractIP, detectDeviceType }     = require('./fingerprint');
const { CircuitBreaker, CIRCUIT_STATES }                    = require('./circuitBreaker');

module.exports = {
  sanitizeMiddleware, sanitizeObject, sanitizeValue,
  buildFingerprint, extractIP, detectDeviceType,
  CircuitBreaker, CIRCUIT_STATES,
};
