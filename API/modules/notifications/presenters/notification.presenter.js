'use strict';

const localizeNotificationItem = (item) => {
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
      messageKey: messageKey,
      messageArgs: args
    }
  };
};

module.exports = { localizeNotificationItem };
