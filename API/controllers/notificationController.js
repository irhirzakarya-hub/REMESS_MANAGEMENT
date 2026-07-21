const notificationService = require('../services/notificationService');
const { localizeNotificationsResult } = require('../utils/notificationPresenter');

exports.getNotifications = async (req, res, next) => {
  try {
    const result = await notificationService.getNotificationsForUser(req.user._id, req.query);
    return res.status(200).json(localizeNotificationsResult(req, result));
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAsRead(req.user._id, req.params.id);
    return res.status(200).json(localizeNotificationsResult(req, result));
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllRead(req.user._id);
    if (result && result.messageKey) {
      const { messageKey, ...rest } = result;
      return res.status(200).json({ ...rest, message: req.__(messageKey) });
    }
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

exports.deleteNotification = async (req, res, next) => {
  try {
    const result = await notificationService.deleteNotification(req.user._id, req.params.id);
    return res.status(200).json(localizeNotificationsResult(req, result));
  } catch (err) {
    next(err);
  }
};
