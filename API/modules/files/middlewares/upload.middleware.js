'use strict';

const multer = require('multer');
const { getGridFsStorage } = require('../../../config/gridfs');
const { ValidationError } = require('../../../core/errors/types');

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'application/pdf']);

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new ValidationError('Invalid file type. Only PNG, JPEG, and PDF are allowed.', 'file'));
  }
  return cb(null, true);
};

let upload;

const getUpload = () => {
  if (!upload) {
    upload = multer({
      storage: getGridFsStorage(),
      limits: { fileSize: MAX_SIZE_BYTES },
      fileFilter
    });
  }
  return upload;
};

module.exports = { getUpload };
