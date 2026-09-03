'use strict';

/**
 * Dashboard Routes
 * @module modules/dashboard/dashboard.routes
 */

const router = require('express').Router();
const DashboardController = require('../controllers/dashboard.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');

router.use(authMiddleware());

router.get('/stats', DashboardController.getDashboardStats);

module.exports = router;
