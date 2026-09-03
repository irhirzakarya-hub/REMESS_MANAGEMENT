let ioInstance = null;

const setIo = (io) => {
  ioInstance = io;
};

const getIo = () => {
  if (!ioInstance) {
    throw new Error('Socket.io has not been initialized!');
  }
  return ioInstance;
};

/**
 * Global emit wrapper for sending real-time events to all clients
 * @param {string} event - The event name (e.g., 'db_changed')
 * @param {object} payload - The data payload
 */
const emitGlobal = (event, payload) => {
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
};

/**
 * Emit event to a specific user
 * @param {string} userId - The user ID room
 * @param {string} event - The event name
 * @param {object} payload - The data payload
 */
const emitToUser = (userId, event, payload) => {
  if (ioInstance) {
    ioInstance.to(userId.toString()).emit(event, payload);
  }
};

module.exports = {
  setIo,
  getIo,
  emitGlobal,
  emitToUser
};
