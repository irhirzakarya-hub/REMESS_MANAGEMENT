'use strict';

/**
 * Notification Routes
 * @module modules/notifications/notification.routes
 */

const router = require('express').Router();
const NotificationController = require('../controllers/notification.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');

router.use(authMiddleware());

router.get('/', NotificationController.getNotifications);
router.patch('/:id/read', NotificationController.markAsRead);
router.patch('/read-all', NotificationController.markAllRead);
router.delete('/:id', NotificationController.deleteNotification);

module.exports = router;
