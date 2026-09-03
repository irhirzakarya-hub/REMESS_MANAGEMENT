'use strict';

/**
 * Database Connection — MongoDB via Mongoose
 *
 * Enhanced connection with:
 *   - Retry on initial failure (up to 5 attempts with backoff)
 *   - Connection event logging
 *   - Graceful disconnect with timeout
 *   - Connection status reporting
 *
 * @module core/db/connection
 */

const mongoose = require('mongoose');

let _status = 'disconnected'; // 'connecting' | 'connected' | 'disconnected' | 'error'

/**
 * Connect to MongoDB with retry logic.
 *
 * @param {string} [uri] — defaults to process.env.MONGODB_URI
 * @param {Object} [opts] — Mongoose connect options override
 * @returns {Promise<void>}
 */
async function connectDB(uri, opts = {}) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('[core/db] MONGODB_URI is not set in environment');

  const options = {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS         : 45000,
    maxPoolSize             : 10,
    ...opts,
  };

  _status = 'connecting';

  const MAX_ATTEMPTS = 5;
  let lastError;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await mongoose.connect(mongoUri, options);
      _status = 'connected';
      console.log(`✅ [DB] MongoDB connected (attempt ${attempt})`);

      mongoose.connection.on('disconnected', () => {
        _status = 'disconnected';
        console.warn('[DB] MongoDB disconnected');
      });
      mongoose.connection.on('reconnected', () => {
        _status = 'connected';
        console.log('[DB] MongoDB reconnected');
      });
      mongoose.connection.on('error', (err) => {
        _status = 'error';
        console.error('[DB] MongoDB error:', err.message);
      });

      // Seed default admin if no users exist
      try {
        const User = require('../../modules/users/models/User');
        const AuthCredential = require('../../modules/auth/models/AuthCredential');
        const userCount = await User.countDocuments();
        if (userCount === 0) {
          console.log('🌱 No users found. Seeding default admin user...');
          const user = await User.create({
            fullName: 'Admin User',
            email: 'admin@example.com',
            role: 'owner'
          });
          const credential = new AuthCredential({ user: user._id, provider: 'local' });
          await credential.setPassword('Password123');
          console.log('✅ Default admin user created successfully.');
        }
      } catch (seedErr) {
        console.error('❌ Failed to seed admin user:', seedErr.message);
      }

      return;
    } catch (err) {
      lastError = err;
      _status   = 'error';

      if (attempt < MAX_ATTEMPTS) {
        const delay = 1000 * attempt; // 1s, 2s, 3s, 4s
        console.warn(`[DB] Connection attempt ${attempt} failed. Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw new Error(`[core/db] Failed to connect after ${MAX_ATTEMPTS} attempts: ${lastError.message}`);
}

/**
 * Gracefully disconnect from MongoDB.
 *
 * @param {number} [timeoutMs=5000]
 * @returns {Promise<void>}
 */
async function disconnectDB(timeoutMs = 5000) {
  if (mongoose.connection.readyState === 0) return; // already disconnected

  await Promise.race([
    mongoose.disconnect(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('[core/db] Disconnect timed out')), timeoutMs),
    ),
  ]);

  _status = 'disconnected';
  console.log('[DB] MongoDB disconnected cleanly');
}

/**
 * @returns {'connecting'|'connected'|'disconnected'|'error'}
 */
function getDBStatus() {
  return _status;
}

module.exports = { connectDB, disconnectDB, getDBStatus };
