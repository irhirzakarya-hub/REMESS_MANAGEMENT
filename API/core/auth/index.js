'use strict';

/** @module core/auth */
const jwt        = require('./jwt');
const password   = require('./password');
const revocation = require('./revocation');
module.exports   = { ...jwt, ...password, ...revocation };
