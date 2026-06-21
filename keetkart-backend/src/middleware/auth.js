/**
 * Advanced Authentication & Authorization Middleware
 * Fixed: reads 'accessToken' cookie (matching frontend), not 'jwt'
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AuthenticationError, AuthorizationError } = require('../utils/AppError');
const logger = require('../utils/logger');
const catchAsync = require('../utils/catchAsync');

// BUG FIX: Extract token — check 'accessToken' cookie (frontend sets this name)
const extractToken = (req) => {
  if (req.headers.authorization?.startsWith('Bearer')) {
    return req.headers.authorization.split(' ')[1];
  }
  // BUG FIX: frontend sets cookie named 'accessToken', not 'jwt'
  if (req.cookies?.accessToken) return req.cookies.accessToken;
  if (req.cookies?.jwt) return req.cookies.jwt; // fallback for backward compat
  return null;
};

// Main auth middleware
const auth = catchAsync(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new AuthenticationError('Please log in to access this resource');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'keetkart',
      audience: 'keetkart-api',
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AuthenticationError('Token expired. Please refresh your session.');
    }
    throw new AuthenticationError('Invalid token. Please log in again.');
  }

  const user = await User.findById(decoded.id).select('+passwordChangedAt');
  if (!user) {
    throw new AuthenticationError('User no longer exists');
  }

  if (user.isBanned) {
    logger.audit?.('BANNED_USER_ACCESS_ATTEMPT', { userId: user._id, path: req.path });
    throw new AuthenticationError('Your account has been suspended. Contact support.');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Your account is inactive. Please verify your email.');
  }

  req.user = user;
  req.token = token;
  req.tokenPayload = decoded;
  next();
});

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AuthorizationError(`Access denied. Required role: ${roles.join(' or ')}`);
    }
    next();
  };
};

const adminOnly = authorize('admin');
const sellerOnly = authorize('seller', 'admin');
const buyerOnly = authorize('buyer', 'admin');

// Alias: routes use restrictTo(...roles) — same as authorize
const restrictTo = authorize;

// Optional auth — attaches user if token present, but doesn't block unauthenticated requests
const optionalAuth = catchAsync(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'keetkart',
      audience: 'keetkart-api',
    });
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (user && !user.isBanned && user.isActive) {
      req.user = user;
      req.token = token;
      req.tokenPayload = decoded;
    }
  } catch {
    // Invalid token — proceed as unauthenticated
  }
  next();
});

module.exports = { auth, authorize, restrictTo, optionalAuth, adminOnly, sellerOnly, buyerOnly };
