'use strict';

/**
 * Session Fingerprinting
 *
 * Generates a device fingerprint from request metadata.
 * Used to detect session hijacking: if the fingerprint changes
 * mid-session on a refresh, we log a warning (or optionally reject).
 *
 * Inputs: User-Agent + IP + Accept-Language
 * Output: SHA-256 hex digest (64 chars) — no PII stored directly.
 *
 * @module core/security/fingerprint
 */

const { hashSHA256 } = require('../crypto/hashing');

/**
 * Extract the best available IP from a request.
 * Handles X-Forwarded-For (proxies/load balancers).
 *
 * @param {import('express').Request} req
 * @returns {string}
 */
function extractIP(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    // X-Forwarded-For can be "client, proxy1, proxy2" — take the first (client)
    return forwarded.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || '';
}

/**
 * Build a session fingerprint from request metadata.
 *
 * @param {import('express').Request} req
 * @returns {{ fingerprint: string, userAgent: string, ip: string, acceptLanguage: string, deviceType: string }}
 */
function buildFingerprint(req) {
  const userAgent      = req.headers['user-agent']      || '';
  const ip             = extractIP(req);
  const acceptLanguage = req.headers['accept-language'] || '';

  const fingerprint = hashSHA256(`${userAgent}|${ip}|${acceptLanguage}`);
  const deviceType  = detectDeviceType(userAgent);

  return { fingerprint, userAgent, ip, acceptLanguage, deviceType };
}

/**
 * Infer device type from User-Agent string.
 *
 * @param {string} userAgent
 * @returns {'mobile'|'tablet'|'desktop'|'unknown'}
 */
function detectDeviceType(userAgent) {
  if (!userAgent) return 'unknown';
  const ua = userAgent.toLowerCase();
  if (/mobile|android|iphone/.test(ua) && !/ipad/.test(ua)) return 'mobile';
  if (/tablet|ipad/.test(ua)) return 'tablet';
  if (ua.length > 0) return 'desktop';
  return 'unknown';
}

module.exports = { buildFingerprint, extractIP, detectDeviceType };
