'use strict';

/**
 * Response Sender — Express
 *
 * Injects helper methods on `res` so every handler uses the same envelope:
 *   res.sendSuccess(data, status?)
 *   res.sendError(code, message, status?, field?)
 *   res.sendCreated(data)
 *   res.sendNoContent()
 *   res.sendPaginated(docs, paginationMeta)
 *
 * Usage: app.use(responseSenderMiddleware()) before your routes.
 *
 * @module core/response/sender
 */

'use strict';

/**
 * Build the success envelope.
 * { success: true, data: T, meta?: PaginationMeta }
 */
function successEnvelope(data, meta) {
  return {
    success: true,
    data,
    ...(meta ? { meta } : {}),
  };
}

/**
 * Build the error envelope.
 * { success: false, error: { code, message, field? } }
 */
function errorEnvelope(code, message, field) {
  return {
    success: false,
    error: {
      code,
      message,
      ...(field ? { field } : {}),
    },
  };
}

// ─── Middleware ───────────────────────────────────────────────────────────────

/**
 * Express middleware — attaches response helpers to every `res` object.
 *
 * @returns {Function} Express middleware
 *
 * @example
 * // app.js
 * app.use(responseSenderMiddleware());
 *
 * // In a controller:
 * res.sendSuccess({ user });
 * res.sendCreated({ user });
 * res.sendError('VAL_001', 'Email is invalid', 400, 'email');
 * res.sendPaginated(docs, { page, limit, total, totalPages });
 */
function responseSenderMiddleware() {
  return function attachResponseHelpers(req, res, next) {

    /**
     * 200 OK — generic success.
     * @param {*}      data
     * @param {number} [status=200]
     */
    res.sendSuccess = function (data, status = 200) {
      if (data && typeof data.message === 'string' && req.t) {
        data = { ...data, message: req.t(data.message) };
      }
      return res.status(status).json(successEnvelope(data));
    };

    /**
     * 201 Created.
     * @param {*} data
     */
    res.sendCreated = function (data) {
      if (data && typeof data.message === 'string' && req.t) {
        data = { ...data, message: req.t(data.message) };
      }
      return res.status(201).json(successEnvelope(data));
    };

    /**
     * 204 No Content.
     */
    res.sendNoContent = function () {
      return res.status(204).end();
    };

    /**
     * Error response.
     * @param {string} code    — machine-readable error code
     * @param {string} message — human-readable message (or i18n key)
     * @param {number} [status=400]
     * @param {string} [field] — form field that caused the error
     */
    res.sendError = function (code, message, status = 400, field) {
      const msg = req.t ? req.t(message) : message;
      return res.status(status).json(errorEnvelope(code, msg, field));
    };

    /**
     * Paginated list response.
     * @param {Array}  docs
     * @param {Object} meta — { page, limit, total, totalPages, hasNext, hasPrev }
     */
    res.sendPaginated = function (docs, meta) {
      return res.status(200).json({
        success: true,
        data: docs,
        meta,
      });
    };

    next();
  };
}

module.exports = { responseSenderMiddleware, successEnvelope, errorEnvelope };
