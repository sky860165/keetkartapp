/**
 * Advanced Auth Controller
 * Fixed: added refreshToken handler, consistent response shape
 */
const authService = require('../services/authService');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AuthenticationError } = require('../utils/AppError');

class AuthController {
  register = catchAsync(async (req, res) => {
    const result = await authService.register(req.body);
    // After register, auto-login and send tokens so frontend gets accessToken
    await authService.createSendTokens(result, 201, res);
  });

  login = catchAsync(async (req, res) => {
    const { email, password } = req.body;
    const result = await authService.login(email, password, req);

    if (result.requires2FA) {
      return ResponseHandler.success(res, { requires2FA: true, tempToken: result.tempToken }, '2FA required');
    }

    await authService.createSendTokens(result.user, 200, res);
  });

  // BUG FIX: Added refreshToken endpoint called by frontend axios interceptor
  refreshToken = catchAsync(async (req, res) => {
    const refreshToken = req.body.refreshToken || req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new AuthenticationError('No refresh token provided');
    }

    let decoded;
    try {
      // SECURITY FIX: Verify issuer & audience so accessToken cannot be used as refreshToken
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, {
        issuer: 'keetkart',
        audience: 'keetkart-api',
      });
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token');
    }

    const user = await User.findById(decoded.id);
    if (!user || user.isBanned || !user.isActive) {
      throw new AuthenticationError('User not found or account suspended');
    }

    const crypto = require('crypto');
    const jti = crypto.randomUUID();
    const accessToken = authService.signAccessToken(user._id, jti);
    const newRefreshToken = authService.signRefreshToken(user._id, jti);

    res.status(200).json({
      status: 'success',
      data: {
        accessToken,
        refreshToken: newRefreshToken,
        user,
      },
    });
  });

  verify2FA = catchAsync(async (req, res) => {
    const { tempToken, code } = req.body;
    if (!tempToken || !code) {
      throw new AuthenticationError('tempToken and code are required');
    }
    // SECURITY FIX: Use jwt.verify (not jwt.decode) to validate signature & expiry
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch (err) {
      throw new AuthenticationError('Invalid or expired 2FA session. Please log in again.');
    }
    const user = await authService.verify2FA(decoded.id, code);
    await authService.createSendTokens(user, 200, res);
  });

  setup2FA = catchAsync(async (req, res) => {
    const result = await authService.setup2FA(req.user._id);
    ResponseHandler.success(res, result, '2FA setup initiated. Save your backup codes.');
  });

  enable2FA = catchAsync(async (req, res) => {
    const { code } = req.body;
    const user = await authService.verify2FA(req.user._id, code);
    user.twoFactorEnabled = true;
    await user.save({ validateBeforeSave: false });
    ResponseHandler.success(res, null, '2FA enabled successfully');
  });

  logout = catchAsync(async (req, res) => {
    await authService.logout(req.user._id, req.token, res);
    ResponseHandler.success(res, null, 'Logged out successfully');
  });

  logoutAll = catchAsync(async (req, res) => {
    await authService.logoutAll(req.user._id, req.tokenPayload?.jti);
    ResponseHandler.success(res, null, 'Logged out from all devices');
  });

  forgotPassword = catchAsync(async (req, res) => {
    const { email } = req.body;
    await authService.forgotPassword(email);
    ResponseHandler.success(res, null, 'Password reset link sent to your email');
  });

  resetPassword = catchAsync(async (req, res) => {
    const { password, passwordConfirm } = req.body;
    const user = await authService.resetPassword(req.params.token, password, passwordConfirm);
    await authService.createSendTokens(user, 200, res);
  });

  updatePassword = catchAsync(async (req, res) => {
    const { currentPassword, password, passwordConfirm } = req.body;
    const user = await authService.updatePassword(req.user._id, currentPassword, password, passwordConfirm);
    await authService.createSendTokens(user, 200, res);
  });

  verifyEmail = catchAsync(async (req, res) => {
    const user = await authService.verifyEmail(req.params.token);
    ResponseHandler.success(res, { user }, 'Email verified successfully');
  });

  getMe = catchAsync(async (req, res) => {
    ResponseHandler.success(res, req.user, 'User profile retrieved');
  });

  getSessions = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id).select('sessions');
    ResponseHandler.success(res, user.sessions, 'Active sessions retrieved');
  });
}

module.exports = new AuthController();
