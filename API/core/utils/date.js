'use strict';

/**
 * Date Utilities
 *
 * Parse expiry strings ('15m', '7d', '1h'), check expiry, relative time.
 *
 * @module core/utils/date
 */

const UNIT_MAP = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 60 * 60 * 24,
  w: 60 * 60 * 24 * 7,
};

/**
 * Parse an expiry string like '15m', '7d', '1h', '30s' into seconds.
 *
 * @param {string|number} expiry — e.g. '15m', '7d', 900
 * @returns {number} seconds
 * @throws {Error} if format is unrecognised
 *
 * @example
 * parseExpiry('15m')  // → 900
 * parseExpiry('7d')   // → 604800
 * parseExpiry(900)    // → 900
 */
function parseExpiry(expiry) {
  if (typeof expiry === 'number') return expiry;

  const match = String(expiry).trim().match(/^(\d+)([smhdw])$/);
  if (!match) {
    throw new Error(`[core/utils/date] Invalid expiry format: "${expiry}". Expected e.g. '15m', '7d'.`);
  }

  const [, amount, unit] = match;
  return parseInt(amount, 10) * UNIT_MAP[unit];
}

/**
 * Returns a future Date from now + the given expiry.
 *
 * @param {string|number} expiry — e.g. '7d'
 * @returns {Date}
 *
 * @example
 * fromNow('7d') // → Date 7 days from now
 */
function fromNow(expiry) {
  const seconds = parseExpiry(expiry);
  return new Date(Date.now() + seconds * 1000);
}

/**
 * Returns true if the given date is in the past.
 *
 * @param {Date|number} date — Date object or Unix timestamp (ms)
 * @returns {boolean}
 */
function isExpired(date) {
  const ts = date instanceof Date ? date.getTime() : date;
  return ts < Date.now();
}

/**
 * Seconds remaining until the given expiry timestamp.
 *
 * @param {number} expUnixSeconds — JWT `exp` claim (seconds since epoch)
 * @returns {number} seconds remaining (0 if already expired)
 */
function secondsUntil(expUnixSeconds) {
  const nowSec = Math.floor(Date.now() / 1000);
  return Math.max(0, expUnixSeconds - nowSec);
}

/**
 * Convert a Date (or ISO string) to a clean ISO string.
 *
 * @param {Date|string} date
 * @returns {string}
 */
function toISOString(date) {
  return new Date(date).toISOString();
}

module.exports = { parseExpiry, fromNow, isExpired, secondsUntil, toISOString };
