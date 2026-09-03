'use strict';

/**
 * Circuit Breaker
 *
 * Protects calls to external services (Google Sheets API, email, etc.)
 * from cascading failures. When a service is unreachable, the breaker
 * opens and fails fast instead of queuing up slow timeouts.
 *
 * States:
 *   CLOSED   → normal operation; failures counted
 *   OPEN     → service declared down; requests rejected immediately
 *   HALF-OPEN → cooldown expired; one probe request allowed through
 *               ─ success → back to CLOSED
 *               ─ failure → back to OPEN (reset timer)
 *
 * @module core/security/circuitBreaker
 *
 * @example
 * const sheetsBreaker = new CircuitBreaker({ name: 'google-sheets', threshold: 5, timeout: 30000 });
 *
 * async function callSheets(data) {
 *   return sheetsBreaker.execute(() => googleSheets.append(data));
 * }
 */

'use strict';

const STATES = { CLOSED: 'CLOSED', OPEN: 'OPEN', HALF_OPEN: 'HALF_OPEN' };

class CircuitBreaker {
  /**
   * @param {Object} options
   * @param {string} [options.name='unnamed']       — identifier for logs
   * @param {number} [options.threshold=5]          — failures before OPEN
   * @param {number} [options.timeout=30000]        — ms to wait before HALF-OPEN
   * @param {number} [options.successThreshold=2]   — successes to close from HALF-OPEN
   */
  constructor(options = {}) {
    this.name             = options.name             || 'unnamed';
    this.threshold        = options.threshold        || 5;
    this.timeout          = options.timeout          || 30_000;
    this.successThreshold = options.successThreshold || 2;

    this._state          = STATES.CLOSED;
    this._failureCount   = 0;
    this._successCount   = 0;
    this._lastFailureTime = null;
  }

  get state() { return this._state; }

  /**
   * Execute `fn` through the circuit breaker.
   *
   * @template T
   * @param {() => Promise<T>} fn
   * @returns {Promise<T>}
   * @throws {Error} if circuit is OPEN
   */
  async execute(fn) {
    if (this._state === STATES.OPEN) {
      const elapsed = Date.now() - this._lastFailureTime;
      if (elapsed >= this.timeout) {
        this._state = STATES.HALF_OPEN;
        console.log(`[CircuitBreaker:${this.name}] Entering HALF-OPEN state`);
      } else {
        const wait = Math.ceil((this.timeout - elapsed) / 1000);
        throw new Error(`[CircuitBreaker:${this.name}] Circuit is OPEN. Retry in ~${wait}s.`);
      }
    }

    try {
      const result = await fn();
      this._onSuccess();
      return result;
    } catch (err) {
      this._onFailure();
      throw err;
    }
  }

  _onSuccess() {
    this._failureCount = 0;
    if (this._state === STATES.HALF_OPEN) {
      this._successCount++;
      if (this._successCount >= this.successThreshold) {
        this._state        = STATES.CLOSED;
        this._successCount = 0;
        console.log(`[CircuitBreaker:${this.name}] Circuit CLOSED — service recovered`);
      }
    }
  }

  _onFailure() {
    this._failureCount++;
    this._lastFailureTime = Date.now();

    if (this._state === STATES.HALF_OPEN || this._failureCount >= this.threshold) {
      this._state        = STATES.OPEN;
      this._successCount = 0;
      console.error(
        `[CircuitBreaker:${this.name}] Circuit OPEN after ${this._failureCount} failures`,
      );
    }
  }

  /** Manually reset to CLOSED (useful in tests or admin commands). */
  reset() {
    this._state         = STATES.CLOSED;
    this._failureCount  = 0;
    this._successCount  = 0;
    this._lastFailureTime = null;
  }

  /** Return a summary of the current breaker state. */
  stats() {
    return {
      name        : this.name,
      state       : this._state,
      failures    : this._failureCount,
      threshold   : this.threshold,
      lastFailure : this._lastFailureTime,
    };
  }
}

module.exports = { CircuitBreaker, CIRCUIT_STATES: STATES };
