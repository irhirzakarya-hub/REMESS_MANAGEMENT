class ServiceError extends Error {
  constructor(messageKey, status = 400, details) {
    super(messageKey);
    this.name = 'ServiceError';
    this.messageKey = messageKey;
    this.status = status;
    if (details !== undefined) {
      this.details = details;
    }
  }

  static withRawMessage(status, rawMessage) {
    const err = new ServiceError('validation.error', status);
    err.rawMessage = rawMessage;
    return err;
  }

  static badRequest(messageKey, details) {
    return new ServiceError(messageKey, 400, details);
  }

  static unauthorized(messageKey = 'common.unauthorized', details) {
    return new ServiceError(messageKey, 401, details);
  }

  static forbidden(messageKey = 'role.forbidden_not_owner', details) {
    return new ServiceError(messageKey, 403, details);
  }

  static notFound(messageKey, details) {
    return new ServiceError(messageKey, 404, details);
  }
}

module.exports = ServiceError;
