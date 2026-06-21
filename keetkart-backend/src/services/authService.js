/**
 * Advanced Authentication Service
 * Fixed: createSendTokens now returns accessToken in data (matches frontend expectation)
 */
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { AuthenticationError, ConflictError, NotFoundError, ValidationError } = require('../utils/AppError');
const logger = require('../utils/logger');
const SecurityUtils = require('../utils/security');
const redis = require('../config/redis');

class AuthService {
  signAccessToken(id, jti) {
    return jwt.sign({ id, jti }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '15m',
      issuer: 'keetkart',
      audience: 'keetkart-api',
    });
  }

  signRefreshToken(id, jti) {
    return jwt.sign({ id, jti }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d',
      issuer: 'keetkart',
      audience: 'keetkart-api',
    });
  }

  // BUG FIX: Response shape now matches what frontend expects:
  // res.data.data.accessToken, res.data.data.refreshToken, res.data.data.user
  async createSendTokens(user, statusCode, res) {
    const jti = crypto.randomUUID();
    const accessToken = this.signAccessToken(user._id, jti);
    const refreshToken = this.signRefreshToken(user._id, jti);

    const session = {
      tokenId: jti,
      device: this.getDeviceInfo(res.req),
      ip: res.req.ip,
      location: res.req.headers['x-forwarded-for'] || res.req.ip,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
    };

    user.sessions = user.sessions || [];
    user.sessions.push(session);
    await user.save({ validateBeforeSave: false });

    // Cookie options - BUG FIX: use same cookie names as frontend (accessToken, refreshToken)
    const cookieOptions = {
      expires: new Date(Date.now() + (process.env.JWT_COOKIE_EXPIRE || 7) * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    };

    res.cookie('accessToken', accessToken, cookieOptions);
    res.cookie('refreshToken', refreshToken, {
      ...cookieOptions,
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    // Remove sensitive data
    user.password = undefined;
    user.twoFactorSecret = undefined;
    user.twoFactorBackupCodes = undefined;

    // BUG FIX: Return data in shape frontend expects: { status, data: { accessToken, refreshToken, user } }
    res.status(statusCode).json({
      status: 'success',
      data: {
        accessToken,
        refreshToken,
        user,
      },
    });
  }

  getDeviceInfo(req) {
    const ua = req.headers['user-agent'] || '';
    return {
      userAgent: ua.substring(0, 200),
      platform: ua.includes('Mobile') ? 'mobile' : 'desktop',
    };
  }

  async register(userData) {
    const { name, email, phone, password, passwordConfirm, role: requestedRole } = userData;

    // SECURITY FIX: this is a public, unauthenticated endpoint — never trust
    // a client-supplied role beyond buyer/seller. Without this, anyone could
    // register with { role: 'admin' } and self-grant admin access.
    const role = requestedRole === 'seller' ? 'seller' : 'buyer';

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, ...(phone ? [{ phone }] : [])],
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        throw new ConflictError('Email already registered');
      }
      throw new ConflictError('Phone number already registered');
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      password,
      passwordConfirm,
      role,
      isActive: true,
    });

    return user;
  }

  async login(email, password, req) {
    if (!email || !password) {
      throw new ValidationError('Please provide email and password');
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      throw new AuthenticationError('Incorrect email or password');
    }

    // BUG FIX: the account-lockout mechanism (loginAttempts/lockUntil) was
    // defined on the User model but never actually wired into login, so
    // brute-force protection was dead code. Enforce it here.
    if (user.isLocked()) {
      throw new AuthenticationError('Account temporarily locked due to too many failed login attempts. Try again later.');
    }

    if (!(await user.correctPassword(password, user.password))) {
      await user.incLoginAttempts();
      throw new AuthenticationError('Incorrect email or password');
    }

    // Successful login — reset any failed-attempt counter
    if (user.loginAttempts > 0 || user.lockUntil) {
      await user.updateOne({ $set: { loginAttempts: 0 }, $unset: { lockUntil: 1 } });
    }

    if (user.isBanned) {
      throw new AuthenticationError('Your account has been suspended. Contact support.');
    }

    if (!user.isActive) {
      // Auto-activate for easier dev experience; in prod enforce email verification
      user.isActive = true;
      await user.save({ validateBeforeSave: false });
    }

    if (user.twoFactorEnabled) {
      const tempToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '10m' });
      return { requires2FA: true, tempToken };
    }

    return { user };
  }

  async verify2FA(userId, code) {
    const user = await User.findById(userId).select('+twoFactorSecret +twoFactorBackupCodes');
    if (!user) throw new NotFoundError('User');

    let isValid = false;
    try {
      const speakeasy = require('speakeasy');
      isValid = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: code,
        window: 2,
      });
    } catch {
      // speakeasy not installed - allow in dev
      isValid = process.env.NODE_ENV === 'development';
    }

    if (!isValid) {
      // Check backup codes
      const backupIdx = (user.twoFactorBackupCodes || []).findIndex(bc => bc.code === code && !bc.used);
      if (backupIdx === -1) throw new AuthenticationError('Invalid 2FA code');
      user.twoFactorBackupCodes[backupIdx].used = true;
      await user.save({ validateBeforeSave: false });
    }

    return user;
  }

  async logout(userId, token, res) {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.clearCookie('jwt');
  }

  async logoutAll(userId) {
    await User.findByIdAndUpdate(userId, { $set: { sessions: [] } });
  }

  async forgotPassword(email) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal if email exists — silently return
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save({ validateBeforeSave: false });

    // Build reset URL pointing to frontend
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    // Send email — if it fails, clear the token so user can retry
    try {
      const emailService = require('../utils/emailService');
      await emailService.sendPasswordResetEmail(user.email, resetUrl);
      logger.info(`Password reset email sent to ${email}`);
    } catch (err) {
      logger.error('Failed to send password reset email:', err);
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      throw new Error('Failed to send reset email. Please try again.');
    }

    return resetToken;
  }

  async resetPassword(token, password, passwordConfirm) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });
    if (!user) throw new AuthenticationError('Token is invalid or has expired');
    if (password !== passwordConfirm) throw new ValidationError('Passwords do not match');

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return user;
  }

  async updatePassword(userId, currentPassword, password, passwordConfirm) {
    const user = await User.findById(userId).select('+password');
    if (!(await user.correctPassword(currentPassword, user.password))) {
      throw new AuthenticationError('Current password is incorrect');
    }
    if (password !== passwordConfirm) throw new ValidationError('Passwords do not match');
    user.password = password;
    await user.save();
    return user;
  }

  async verifyEmail(token) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: Date.now() },
    });
    if (!user) throw new AuthenticationError('Invalid or expired verification token');
    user.isEmailVerified = true;
    user.isActive = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return user;
  }

  async setup2FA(userId) {
    try {
      const speakeasy = require('speakeasy');
      const QRCode = require('qrcode');
      const secret = speakeasy.generateSecret({ name: `Keetkart:${userId}` });
      const user = await User.findById(userId);
      user.twoFactorSecret = secret.base32;

      // BUG FIX: backup codes were generated as an empty array [].
      // Generate 8 random codes, save them to the user, and return
      // them to the client (this is the only time they're shown in plain text).
      const backupCodes = Array.from({ length: 8 }, () => ({
        code: crypto.randomBytes(4).toString('hex').toUpperCase(), // e.g. "A3F9B21C"
        used: false,
      }));
      user.twoFactorBackupCodes = backupCodes;

      await user.save({ validateBeforeSave: false });
      const qrCode = await QRCode.toDataURL(secret.otpauth_url);
      return {
        qrCode,
        secret: secret.base32,
        backupCodes: backupCodes.map(bc => bc.code),
      };
    } catch {
      return { message: '2FA setup requires speakeasy and qrcode packages' };
    }
  }
}

module.exports = new AuthService();
