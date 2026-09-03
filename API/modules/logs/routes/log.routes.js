'use strict';

/**
 * Log Routes
 * @module modules/logs/log.routes
 */

const router = require('express').Router();
const LogController = require('../controllers/log.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireRole } = require('../../../core/middleware/role.middleware');

// Protect all log routes - require authentication and 'owner' or 'admin' role
router.use(authMiddleware());
router.use(requireRole('owner', 'admin'));

router.get('/', LogController.getLogs);

module.exports = router;
