'use strict';

/**
 * Shared Redis Client
 *
 * This module exports a singleton `ioredis` client to be reused across
 * the application for WebSockets, Rate Limiting, and Session Revocation.
 *
 * @module core/db/redis
 */

const Redis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

const redisClient = new Redis(REDIS_URL, {
  // Retry strategy: fail-fast or backoff based on your needs
  retryStrategy(times) {
    // Retry up to 10 times, wait 100ms * times (max 2 seconds)
    const delay = Math.min(times * 100, 2000);
    return delay;
  },
});

redisClient.on('connect', () => {
  console.log('✅ Redis connected successfully.');
});

redisClient.on('error', (err) => {
  console.error('❌ Redis Client Error:', err.message);
});

module.exports = redisClient;
