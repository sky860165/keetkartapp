/**
 * Rate Limiting Middleware
 * Works with or without Redis (memory fallback)
 */
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const redis = require('../config/redis');
const { RateLimitError } = require('../utils/AppError');
const logger = require('../utils/logger');

const createRateLimiter = (options) => {
  return rateLimit({
    ...options,
    keyGenerator: (req) => req.ip,
    handler: (req, res, next, opts) => {
      logger.warn('RATE_LIMIT_EXCEEDED', { ip: req.ip, path: req.path });
      return res.status(429).json({
        status: 'fail',
        message: opts.message || 'Too many requests. Please try again later.',
        code: 'ERR_RATE_LIMIT',
      });
    },
    skip: (req) => req.user?.role === 'admin' || req.user?.role === 'superadmin',
  });
};

const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: 'Too many requests from this IP. Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  message: 'Too many authentication attempts. Please try again after an hour.',
  skipSuccessfulRequests: true,
});

const orderLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  message: 'Too many order attempts. Please try again later.',
});

const sellerLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many seller operations. Please slow down.',
});

const adminLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: 'Admin rate limit exceeded.',
});

const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 50,
  delayMs: (hits) => hits * 100,
});

// IP blocker - graceful when Redis unavailable
const ipBlocker = async (req, res, next) => {
  if (!redis.isConnected) return next(); // Skip if Redis not available
  try {
    const isBlocked = await redis.get(`blocked:${req.ip}`);
    if (isBlocked) {
      logger.warn('BLOCKED_IP_ACCESS', { ip: req.ip, path: req.path });
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied. Your IP has been blocked.',
        code: 'ERR_IP_BLOCKED',
      });
    }
  } catch { /* Redis error - allow request */ }
  next();
};

module.exports = {
  apiLimiter,
  authLimiter,
  orderLimiter,
  sellerLimiter,
  adminLimiter,
  speedLimiter,
  ipBlocker,
};
