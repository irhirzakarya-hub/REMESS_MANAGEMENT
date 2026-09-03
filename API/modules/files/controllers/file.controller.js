'use strict';

/**
 * File Controller
 * @module modules/files/file.controller
 */

const FileService = require('../services/file.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const FileController = {
  uploadFile: asyncHandler(async (req, res) => {
    const meta = FileService.getUploadedFileMeta(req.file);
    return res.sendCreated(meta);
  }),

  streamFile: asyncHandler(async (req, res, next) => {
    const { file, stream } = await FileService.getFileForDownload(req.params.id);

    const isDownload = req.query.download === '1';
    res.type(file.contentType || file.filename || 'application/octet-stream');
    res.set('Content-Length', file.length);
    res.set('Content-Disposition', `${isDownload ? 'attachment' : 'inline'}; filename="${file.filename}"`);

    stream.on('error', next);
    return stream.pipe(res);
  }),

  deleteFile: asyncHandler(async (req, res) => {
    await FileService.deleteFileById(req.params.id);
    return res.sendSuccess({ message: 'files.deleted' });
  }),

  filesErrorHandler: (err, req, res, next) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.sendError({ code: 'FILE_TOO_LARGE', message: 'File is too large', status: 413 });
      }
      if (err.isJoi || err.isAppError) {
        return next(err); // let global handler catch it
      }
      return res.sendError({ code: 'FILE_ERROR', message: err.message, status: err.status || 400 });
    }
    return next();
  }
};

module.exports = FileController;
