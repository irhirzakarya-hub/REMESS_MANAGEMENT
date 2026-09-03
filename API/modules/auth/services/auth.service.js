'use strict';

/**
 * Auth Service
 *
 * Business logic for all authentication flows.
 * Keeps controllers thin — they extract input, call this service, return response.
 *
 * Flows:
 *   register()      — create user + credential + session
 *   login()         — verify credentials + issue token pair (or temp token for 2FA)
 *   refreshToken()  — rotate session + issue new token pair
 *   logout()        — deny-list access JTI + revoke refresh session
 *   logoutAll()     — deny-list access JTI + revoke ALL sessions
 *
 * @module modules/auth/auth.service
 */

const User           = require('../../users/models/User');
const AuthCredential = require('../models/AuthCredential');
const RefreshSession = require('../models/RefreshSession');

const { generateTokenPair, generateTempToken, verifyRefreshToken, decodeWithoutVerify }
  = require('../../../core/auth/jwt');
const { revokeJti }         = require('../../../core/auth/revocation');
const { hmacSHA256 }        = require('../../../core/crypto/hashing');
const { buildFingerprint }  = require('../../../core/security/fingerprint');
const { fromNow }           = require('../../../core/utils/date');
const {
  AuthenticationError,
  ForbiddenError,
  AccountLockedError,
  ConflictError,
} = require('../../../core/errors/types');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getSecret() {
  return process.env.JWT_SECRET || '';
}

/**
 * Build the JWT payload from a User document.
 * Keeps the token self-describing for role checks without always hitting the DB.
 */
function buildTokenPayload(user) {
  return {
    _id    : user._id,
    id     : user.id || user._id.toString(),
    email  : user.email,
    role   : user.role,
    roles  : user.roles ?? (user.role ? [user.role] : []),
  };
}

// ─── Service ──────────────────────────────────────────────────────────────────

const AuthService = {

  /**
   * Register a new user with local credentials.
   *
   * @param {{ fullName, email, password, role? }} data
   * @param {import('express').Request} req — for fingerprinting
   * @returns {{ user, accessToken, refreshToken, expiresIn }}
   */
  async register(data, req) {
    const { fullName, email, password, role } = data;

    // Duplicate check
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) throw new ConflictError('This email address is already registered.', 'email');

    // Create user profile
    const user = await User.create({
      fullName,
      email: email.toLowerCase().trim(),
      role : role || 'user',
    });

    // Create credentials separately
    const credential = new AuthCredential({ user: user._id, provider: 'local' });
    await credential.setPassword(password); // handles hashing + history + save

    // Issue tokens
    const tokens = generateTokenPair(buildTokenPayload(user));
    const meta   = buildFingerprint(req);

    await RefreshSession.createSession(
      user._id,
      tokens.refreshToken,
      meta,
      fromNow('7d'),
    );

    return { user, ...tokens };
  },

  /**
   * Login with email + password.
   *
   * @param {{ email, password }} data
   * @param {import('express').Request} req
   * @returns {{ user, accessToken, refreshToken, expiresIn }}
   *        or {{ twoFactorRequired: true, tempToken }}
   */
  async login(data, req) {
    const { email, password } = data;

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    // Timing-safe: same error whether user exists or not
    if (!user) throw new AuthenticationError('Invalid email or password.', 'AUTH_001');

    const credential = await AuthCredential.findOne({ user: user._id, provider: 'local' });
    if (!credential)  throw new AuthenticationError('Invalid email or password.', 'AUTH_001');

    // Account lockout check
    if (credential.isLockedOut()) {
      const seconds = credential.lockoutSecondsLeft();
      const minutes = Math.ceil(seconds / 60);
      // Use i18n key with {{0}} interpolation — translator.js replaces {{0}} with minutes
      throw new AccountLockedError(
        `auth.account_locked::${minutes}`,
        seconds,
      );
    }

    // Password verification
    const valid = await credential.verifyPassword(password);
    if (!valid) {
      await credential.incrementFailedAttempts();
      throw new AuthenticationError('Invalid email or password.', 'AUTH_001');
    }

    // Account status check
    if (user.status === 'blocked') {
      throw new ForbiddenError('Your account has been suspended. Please contact support.', 'AUTH_004');
    }

    // Successful login — reset failed counter
    await credential.resetFailedAttempts();

    // Transparent hash upgrade (fire-and-forget, doesn't block login)
    if (credential.needsRehash()) {
      credential.setPassword(password).catch(() => {});
    }

    // 2FA flow — return temp token instead of full access
    if (credential.two_factor_enabled) {
      const tempToken = generateTempToken(buildTokenPayload(user));
      return { user, twoFactorRequired: true, tempToken };
    }

    // Normal flow — issue token pair + create session
    const tokens = generateTokenPair(buildTokenPayload(user));
    const meta   = buildFingerprint(req);

    await RefreshSession.createSession(user._id, tokens.refreshToken, meta, fromNow('7d'));

    return { user, ...tokens };
  },

  /**
   * Refresh access token using a refresh token.
   * Rotates the session and detects theft if an old token is reused.
   *
   * @param {string}  refreshToken — raw token from client
   * @param {import('express').Request} req
   * @returns {{ accessToken, refreshToken, expiresIn }}
   */
  async refreshToken(refreshToken, req) {
    // Verify the token is a legitimate refresh token
    verifyRefreshToken(refreshToken); // throws on invalid/expired

    const hash    = hmacSHA256(refreshToken, getSecret());
    const session = await RefreshSession.findByHash(hash);

    if (!session) {
      // Token not in active sessions — check if it was already rotated (theft detection)
      const revokedSession = await RefreshSession.findOne({ token_hash: hash });
      if (revokedSession) {
        // Token reuse after rotation = theft detected → revoke entire family
        console.error(
          `[AUTH] Token theft detected! Revoking family ${revokedSession.token_family}`,
        );
        await RefreshSession.revokeByFamily(revokedSession.token_family, 'theft_detected');
      }
      throw new AuthenticationError('Session not found or expired. Please log in again.', 'AUTH_006');
    }

    // Fingerprint mismatch — log for security review (not rejected to avoid false positives
    // from users who change networks or VPNs)
    const meta = buildFingerprint(req);
    if (session.fingerprint && meta.fingerprint && session.fingerprint !== meta.fingerprint) {
      console.warn('[AUTH] Session fingerprint mismatch on refresh', {
        sessionId: session._id.toString(),
        family   : session.token_family,
        stored   : session.fingerprint,
        current  : meta.fingerprint,
        ip       : meta.ip,
      });
    }

    // Load and validate user
    const user = await User.findById(session.user);
    if (!user || user.status === 'blocked') {
      await RefreshSession.revokeByHash(hash, 'admin');
      throw new AuthenticationError('Account no longer active. Please log in again.', 'AUTH_004');
    }

    // Issue new token pair
    const tokens = generateTokenPair(buildTokenPayload(user));

    // Rotate session (old hash → new hash, rotation_count++)
    await RefreshSession.rotateToken(session._id, tokens.refreshToken);

    return tokens;
  },

  /**
   * Logout: deny-list the access token + revoke the refresh session.
   *
   * @param {Object} user           — req.user (from authMiddleware)
   * @param {string} accessToken    — raw access token (from req._accessToken)
   * @param {string} [refreshToken] — raw refresh token (from req.body)
   */
  async logout(user, accessToken, refreshToken) {
    // Deny-list the access token JTI so it can't be reused for its remaining lifetime
    if (accessToken) {
      const payload = decodeWithoutVerify(accessToken);
      if (payload?.jti && payload?.exp) {
        await revokeJti(payload.jti, payload.exp);
      }
    }

    // Revoke the refresh session
    if (refreshToken) {
      const hash = hmacSHA256(refreshToken, getSecret());
      await RefreshSession.revokeByHash(hash, 'logout');
    }
  },

  /**
   * Logout from ALL devices: deny-list JTI + revoke all user sessions.
   *
   * @param {Object} user
   * @param {string} accessToken
   */
  async logoutAll(user, accessToken) {
    if (accessToken) {
      const payload = decodeWithoutVerify(accessToken);
      if (payload?.jti && payload?.exp) {
        await revokeJti(payload.jti, payload.exp);
      }
    }
    await RefreshSession.revokeAllByUser(user._id, 'logout_all');
  },

};

module.exports = AuthService;
