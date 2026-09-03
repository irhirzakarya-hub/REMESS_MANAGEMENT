'use strict';

/**
 * JtiDenylist Model
 *
 * Stores revoked JWT access token identifiers (jti) until their natural expiry.
 * MongoDB TTL index auto-deletes entries when the token would have expired anyway.
 *
 * On startup, call configureRevocation(JtiDenylist) to wire this model
 * into the core/auth/revocation module.
 *
 * @module modules/auth/models/JtiDenylist
 */

const mongoose = require('mongoose');
const { configureRevocation } = require('../../../core/auth/revocation');

const jtiDenylistSchema = new mongoose.Schema(
  {
    jti: {
      type    : String,
      required: true,
      unique  : true,  // idempotent: revoking twice is safe
      index   : true,
    },
    expiresAt: {
      type    : Date,
      required: true,
    },
  },
  {
    collection: 'jtidenylist',
    // No timestamps needed — expiresAt IS the relevant time
  },
);

// TTL index: MongoDB auto-deletes documents when expiresAt is in the past
jtiDenylistSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const JtiDenylist = mongoose.model('JtiDenylist', jtiDenylistSchema);

// Wire into core — done once when this module is first required
configureRevocation(JtiDenylist);

module.exports = JtiDenylist;
