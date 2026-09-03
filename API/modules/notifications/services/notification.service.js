'use strict';

/**
 * Notification Service
 * @module modules/notifications/notification.service
 */

const Notification = require('../models/Notification');
const { NotFoundError } = require('../../../core/errors/types');

let io;

const NotificationService = {
  setIo(socketIo) {
    io = socketIo;
  },

  async createNotification(payload) {
    const notification = await Notification.create(payload);
    if (io && payload.userId) {
      io.to(payload.userId.toString()).emit('notification', notification);
    }
    return notification;
  },

  async getNotificationsForUser(userId, { page = 1, limit = 20 } = {}) {
    const skip = (page - 1) * limit;
    const total = await Notification.countDocuments({ userId });
    const items = await Notification.find({ userId })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return { data: items, meta: { total, page, limit } };
  },

  async markAsRead(userId, id) {
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { isRead: true },
      { new: true }
    ).lean();

    if (!notification) throw new NotFoundError('Notification not found');

    if (io) {
      io.to(userId.toString()).emit('notificationRead', notification);
    }

    return notification;
  },

  async markAllRead(userId) {
    await Notification.updateMany({ userId, isRead: false }, { isRead: true });
    return true;
  },

  async deleteNotification(userId, id) {
    const notification = await Notification.findOneAndDelete({ _id: id, userId }).lean();
    if (!notification) throw new NotFoundError('Notification not found');
    return notification;
  },
};

module.exports = NotificationService;
