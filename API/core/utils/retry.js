'use strict';

/**
 * Retry Utility
 *
 * Retry an async function with exponential backoff and jitter.
 * Useful for flaky DB operations, external API calls, etc.
 *
 * @module core/utils/retry
 */

/**
 * @typedef {Object} RetryOptions
 * @property {number} [attempts=3]      — max number of attempts (including first)
 * @property {number} [delayMs=200]     — base delay in ms (doubles on each retry)
 * @property {number} [maxDelayMs=5000] — cap on delay
 * @property {boolean} [jitter=true]    — add random jitter to avoid thundering herd
 * @property {(err: Error, attempt: number) => boolean} [shouldRetry] — custom predicate
 */

/**
 * Execute `fn` and retry on failure with exponential backoff.
 *
 * @template T
 * @param {() => Promise<T>} fn          — the async function to retry
 * @param {RetryOptions}     [options]
 * @returns {Promise<T>}
 * @throws {Error} the last error after all attempts are exhausted
 *
 * @example
 * const result = await retry(() => User.findById(id), { attempts: 3, delayMs: 100 });
 */
async function retry(fn, options = {}) {
  const {
    attempts    = 3,
    delayMs     = 200,
    maxDelayMs  = 5000,
    jitter      = true,
    shouldRetry = () => true,
  } = options;

  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (attempt === attempts || !shouldRetry(err, attempt)) {
        throw lastError;
      }

      // Exponential backoff: delayMs * 2^(attempt-1)
      let wait = Math.min(delayMs * 2 ** (attempt - 1), maxDelayMs);
      if (jitter) {
        // ±30% random jitter
        wait = wait * (0.7 + Math.random() * 0.6);
      }

      await new Promise(resolve => setTimeout(resolve, Math.round(wait)));
    }
  }

  throw lastError;
}

module.exports = { retry };
