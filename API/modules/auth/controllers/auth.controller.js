'use strict';

/**
 * Auth Controller
 *
 * Thin layer — extracts input, calls AuthService, returns response.
 * All business logic lives in auth.service.js.
 *
 * @module modules/auth/auth.controller
 */

const AuthService    = require('../services/auth.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const AuthController = {

  /**
   * POST /auth/register
   */
  register: asyncHandler(async (req, res) => {
    console.log('[DEBUG] AuthController.register started');
    const result = await AuthService.register(req.body, req);
    return res.sendCreated({
      message     : 'Account created successfully.',
      user        : result.user,
      accessToken : result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn   : result.expiresIn,
    });
  }),

  /**
   * POST /auth/login
   */
  login: asyncHandler(async (req, res) => {
    const result = await AuthService.login(req.body, req);

    // 2FA required — return temp token for OTP verification step
    if (result.twoFactorRequired) {
      return res.sendSuccess({
        message          : 'Two-factor authentication required.',
        twoFactorRequired: true,
        tempToken        : result.tempToken,
      });
    }

    return res.sendSuccess({
      message     : 'Login successful.',
      user        : result.user,
      accessToken : result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn   : result.expiresIn,
    });
  }),

  /**
   * POST /auth/refresh
   * Body: { refreshToken }
   */
  refreshToken: asyncHandler(async (req, res) => {
    const tokens = await AuthService.refreshToken(req.body.refreshToken, req);
    return res.sendSuccess({
      message     : 'Token refreshed successfully.',
      accessToken : tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn   : tokens.expiresIn,
    });
  }),

  /**
   * POST /auth/logout
   * Headers: Authorization: Bearer <accessToken>
   * Body (optional): { refreshToken }
   */
  logout: asyncHandler(async (req, res) => {
    await AuthService.logout(
      req.user,
      req._accessToken,        // set by authMiddleware
      req.body?.refreshToken,
    );
    return res.sendSuccess({ message: 'Logged out successfully.' });
  }),

  /**
   * POST /auth/logout-all
   * Revokes all active sessions for the current user.
   */
  logoutAll: asyncHandler(async (req, res) => {
    await AuthService.logoutAll(req.user, req._accessToken);
    return res.sendSuccess({ message: 'Logged out from all devices.' });
  }),

  /**
   * GET /auth/me
   * Returns the current authenticated user's profile.
   */
  getMe: asyncHandler(async (req, res) => {
    return res.sendSuccess(req.user);
  }),

};

module.exports = AuthController;
