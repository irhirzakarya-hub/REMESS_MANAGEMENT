const localizeNotificationItem = (req, item) => {
  if (!item) return item;
  const plainItem = (item && typeof item.toObject === 'function') ? item.toObject() : item;
  if (!plainItem.data) return plainItem;

  const { messageKey, messageArgs, title } = plainItem.data;
  if (!messageKey) return plainItem;

  const args = Array.isArray(messageArgs)
    ? messageArgs
    : (typeof title === 'string' && title.length > 0 ? [title] : []);

  return {
    ...plainItem,
    data: {
      ...plainItem.data,
      message: args.length > 0 ? req.__(messageKey, ...args) : req.__(messageKey)
    }
  };
};

const localizeNotificationsResult = (req, result) => {
  if (result && result.messageKey) {
    const { messageKey, ...rest } = result;
    return {
      ...rest,
      message: req.__(messageKey)
    };
  }
  if (result && result.success && Array.isArray(result.data)) {
    return {
      ...result,
      data: result.data.map((n) => localizeNotificationItem(req, n))
    };
  }
  if (result && result.success && result.data) {
    return {
      ...result,
      data: localizeNotificationItem(req, result.data)
    };
  }
  return result;
};

module.exports = {
  localizeNotificationItem,
  localizeNotificationsResult
};
