const { emitGlobal } = require('../../services/socket.service');

/**
 * Mongoose plugin to automatically emit Socket.IO events on data changes
 * so connected clients can perform real-time UI synchronization via TanStack Query invalidation.
 */
module.exports = exports = function realtimeSyncPlugin(schema, options) {
  const entityName = options && options.entityName ? options.entityName : 'Unknown';

  // Trigger on document save (create/update)
  schema.post('save', function (doc) {
    // Determine if it was just created or updated based on timestamps if available,
    // though 'save' post hook doesn't reliably give isNew because it's already saved.
    // We'll just pass action: 'saved' and frontend will invalidate anyway.
    emitGlobal('db_changed', {
      entity: entityName,
      action: 'saved',
      id: doc._id
    });
  });

  // Trigger on query delete (findOneAndDelete, findByIdAndDelete)
  schema.post('findOneAndDelete', function (doc) {
    if (doc) {
      emitGlobal('db_changed', {
        entity: entityName,
        action: 'deleted',
        id: doc._id
      });
    }
  });

  // Trigger on query update (findOneAndUpdate, findByIdAndUpdate)
  schema.post('findOneAndUpdate', function (doc) {
    if (doc) {
      emitGlobal('db_changed', {
        entity: entityName,
        action: 'updated',
        id: doc._id
      });
    }
  });

  // Trigger on deleteMany / updateMany
  schema.post('deleteMany', function () {
    emitGlobal('db_changed', {
      entity: entityName,
      action: 'deletedMany'
    });
  });

  schema.post('updateMany', function () {
    emitGlobal('db_changed', {
      entity: entityName,
      action: 'updatedMany'
    });
  });
};
