'use strict';

/**
 * File Service
 * @module modules/files/file.service
 */

const mongoose = require('mongoose');
const { getGridFSBucket } = require('../../../config/gridfs');
const { NotFoundError, ValidationError } = require('../../../core/errors/types');

const parseObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ValidationError('Invalid file ID', 'id');
  }
  return new mongoose.Types.ObjectId(id);
};

const FileService = {
  getUploadedFileMeta(file) {
    if (!file) {
      throw new ValidationError('No file provided', 'file');
    }
    return {
      id: file.id,
      filename: file.filename,
      size: file.size,
      contentType: file.contentType
    };
  },

  async getFileForDownload(id) {
    const _id = parseObjectId(id);
    const bucket = getGridFSBucket();

    const files = await bucket.find({ _id }).toArray();
    if (!files || files.length === 0) {
      throw new NotFoundError('File not found');
    }

    const file = files[0];
    const stream = bucket.openDownloadStream(_id);

    return { file, stream };
  },

  async deleteFileById(id) {
    const _id = parseObjectId(id);
    const bucket = getGridFSBucket();

    const files = await bucket.find({ _id }).toArray();
    if (!files || files.length === 0) {
      throw new NotFoundError('File not found');
    }

    await bucket.delete(_id);
    return true;
  }
};

module.exports = FileService;
