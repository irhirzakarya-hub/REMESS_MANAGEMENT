'use strict';

/**
 * Input Sanitization
 *
 * Strips dangerous characters from user input before it reaches business logic.
 * Not a replacement for parameterised queries — adds a defence-in-depth layer.
 *
 * @module core/security/sanitize
 */

/**
 * Remove null bytes from a string.
 * Null bytes can confuse some parsers and log readers.
 *
 * @param {string} str
 * @returns {string}
 */
function stripNullBytes(str) {
  return typeof str === 'string' ? str.replace(/\0/g, '') : str;
}

/**
 * Strip common XSS vectors from a string.
 * Not a full XSS sanitizer — use DOMPurify on the frontend for that.
 * This protects the backend from script injection in stored fields.
 *
 * @param {string} str
 * @returns {string}
 */
function stripXSS(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

/**
 * Sanitize a value recursively.
 * Works on strings, objects, and arrays.
 *
 * @param {*} value
 * @returns {*}
 */
function sanitizeValue(value) {
  if (typeof value === 'string') {
    return stripXSS(stripNullBytes(value)).trim();
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === 'object') {
    return sanitizeObject(value);
  }
  return value;
}

/**
 * Sanitize all string values in a plain object.
 *
 * @param {Object} obj
 * @returns {Object}
 */
function sanitizeObject(obj) {
  const result = {};
  for (const [key, val] of Object.entries(obj)) {
    // Remove keys that start with $ or contain . (MongoDB operator injection)
    if (key.startsWith('$') || key.includes('.')) continue;
    result[key] = sanitizeValue(val);
  }
  return result;
}

/**
 * Express middleware — sanitizes req.body, req.query, req.params in place.
 *
 * @returns {Function} Express middleware
 *
 * @example
 * app.use(sanitizeMiddleware());
 */
function sanitizeMiddleware() {
  return function sanitizeRequest(req, res, next) {
    if (req.body   && typeof req.body   === 'object') req.body   = sanitizeObject(req.body);
    if (req.params && typeof req.params === 'object') req.params = sanitizeObject(req.params);
    // req.query is read-only in Express 5 — skip it
    next();
  };
}

module.exports = { sanitizeMiddleware, sanitizeObject, sanitizeValue, stripXSS, stripNullBytes };
