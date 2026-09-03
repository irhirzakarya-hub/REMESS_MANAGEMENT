'use strict';

/**
 * Log Controller
 * @module modules/logs/log.controller
 */

const LogService = require('../services/log.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const LogController = {
  getLogs: asyncHandler(async (req, res) => {
    const { userId, module, action, projectId, page, limit } = req.query;

    const filters = {};
    if (userId) filters.userId = userId;
    if (module) filters.module = module;
    if (action) filters.action = action;
    if (projectId) filters.projectId = projectId;

    const result = await LogService.getLogs(filters, { page, limit });

    return res.sendPaginated(result.data, {
      total: result.pagination.total,
      page: result.pagination.page,
      limit: result.pagination.limit,
    });
  }),
};

module.exports = LogController;
