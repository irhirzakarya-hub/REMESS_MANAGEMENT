'use strict';

/**
 * Async Handler Wrapper
 *
 * Wraps an async Express handler so any rejected promise is forwarded
 * to `next(err)` — no more try/catch boilerplate in every controller.
 *
 * @module core/middleware/async.middleware
 *
 * @example
 * router.get('/users', asyncHandler(async (req, res) => {
 *   const users = await UserService.findAll();
 *   res.sendSuccess({ users });
 * }));
 */

/**
 * @param {Function} fn — async (req, res, next) => Promise
 * @returns {Function} Express middleware
 */
function asyncHandler(fn) {
  return function asyncWrapper(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { asyncHandler };
