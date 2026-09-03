'use strict';

/**
 * File Routes
 * @module modules/files/file.routes
 */

const router = require('express').Router();
const FileController = require('../controllers/file.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { getUpload } = require('../middlewares/upload.middleware');

router.use(authMiddleware());

router.post(
  '/',
  (req, res, next) => getUpload().single('file')(req, res, next),
  FileController.filesErrorHandler,
  FileController.uploadFile
);

router.get('/:id', FileController.streamFile);
router.delete('/:id', FileController.deleteFile);

module.exports = router;
