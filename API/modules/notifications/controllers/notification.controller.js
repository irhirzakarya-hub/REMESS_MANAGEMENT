'use strict';

/**
 * Notification Controller
 * @module modules/notifications/notification.controller
 */

const NotificationService = require('../services/notification.service');
const { localizeNotificationItem } = require('../presenters/notification.presenter');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const NotificationController = {
  getNotifications: asyncHandler(async (req, res) => {
    const result = await NotificationService.getNotificationsForUser(req.user._id, req.query);
    const localizedData = result.data.map(localizeNotificationItem);
    return res.sendPaginated({
      data: localizedData,
      total: result.meta.total,
      page: result.meta.page,
      limit: result.meta.limit,
    });
  }),

  markAsRead: asyncHandler(async (req, res) => {
    const notification = await NotificationService.markAsRead(req.user._id, req.params.id);
    return res.sendSuccess(localizeNotificationItem(notification));
  }),

  markAllRead: asyncHandler(async (req, res) => {
    await NotificationService.markAllRead(req.user._id);
    return res.sendSuccess({ message: 'notifications.all_marked_read' });
  }),

  deleteNotification: asyncHandler(async (req, res) => {
    const notification = await NotificationService.deleteNotification(req.user._id, req.params.id);
    return res.sendSuccess(localizeNotificationItem(notification));
  }),
};

module.exports = NotificationController;
