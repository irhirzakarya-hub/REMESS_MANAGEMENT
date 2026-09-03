'use strict';

/** @module core/db/plugins */
const { timestampsPlugin } = require('./timestamps');
const { softDeletePlugin } = require('./softDelete');
const { paginatePlugin } = require('./paginate');
const { autoIndexPlugin } = require('./autoIndex');
const realtimeSyncPlugin = require('./realtimeSync');

module.exports = { timestampsPlugin, softDeletePlugin, paginatePlugin, autoIndexPlugin, realtimeSyncPlugin };
