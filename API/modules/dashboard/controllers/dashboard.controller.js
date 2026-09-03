'use strict';

/**
 * Dashboard Controller
 * @module modules/dashboard/dashboard.controller
 */

const DashboardService = require('../services/dashboard.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const DashboardController = {
  getDashboardStats: asyncHandler(async (req, res) => {
    const stats = await DashboardService.getDashboardStats();
    return res.sendSuccess(stats);
  }),
};

module.exports = DashboardController;
