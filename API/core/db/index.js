'use strict';

/** @module core/db */
const { connectDB, disconnectDB, getDBStatus } = require('./connection');
const { timestampsPlugin, softDeletePlugin, paginatePlugin } = require('./plugins');

module.exports = { connectDB, disconnectDB, getDBStatus, timestampsPlugin, softDeletePlugin, paginatePlugin };
