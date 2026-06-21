/**
 * Advanced Security Middleware
 * Fixed: CSP connectSrc includes localhost for dev, CORS fixed
 */
const helmet = require('helmet');
const cors = require('cors');
const logger = require('../utils/logger');
const SecurityUtils = require('../utils/security');

const isDev = process.env.NODE_ENV !== 'production';

const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      // SECURITY FIX: Removed 'unsafe-inline' from scriptSrc — use nonces or hashes instead
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      // BUG FIX: allow localhost in dev; production uses real API domain
      connectSrc: [
        "'self'",
        "https://api.keetkart.com",
        ...(isDev ? ["http://localhost:5000", "http://localhost:3000"] : []),
      ],
      frameSrc: ["'self'"],
      objectSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  ieNoOpen: true,
  noSniff: true,
  xssFilter: true,
});

// BUG FIX: CORS — allow localhost:3000 and localhost:3001 in development
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      process.env.CLIENT_URL,
      'http://localhost:3000',
      'http://localhost:3001',
      'https://keetkart.com',
      'https://admin.keetkart.com',
      'https://seller.keetkart.com',
    ].filter(Boolean);

    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.audit?.('CORS_BLOCKED', { origin });
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-CSRF-Token',
    'X-Device-Fingerprint',
    'Accept',
    'Origin',
  ],
  exposedHeaders: ['X-Request-Id', 'X-RateLimit-Limit', 'X-RateLimit-Remaining'],
  maxAge: 86400,
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

const sanitizeObject = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(item =>
      typeof item === 'object' && item !== null ? sanitizeObject(item) : SecurityUtils.sanitizeInput(item)
    );
  }
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else if (typeof value === 'string') {
      sanitized[key] = SecurityUtils.sanitizeInput(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
};

const sanitizeRequest = (req, res, next) => {
  if (req.body && typeof req.body === 'object') req.body = sanitizeObject(req.body);
  if (req.query && typeof req.query === 'object') req.query = sanitizeObject(req.query);
  if (req.params && typeof req.params === 'object') req.params = sanitizeObject(req.params);
  next();
};

const threatDetection = (req, res, next) => {
  const threats = [];
  const sqlPattern = /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|EXEC|SCRIPT)\b)|(--|#|\/\*|\*\/)/i;
  const bodyStr = JSON.stringify(req.body || {});
  if (sqlPattern.test(bodyStr)) threats.push('potential_sql_injection');

  const pathTraversalPattern = /\.\.(\/|\\)/;
  if (pathTraversalPattern.test(req.path)) threats.push('path_traversal');

  const contentLength = parseInt(req.headers['content-length'] || 0);
  if (contentLength > 10 * 1024 * 1024) threats.push('oversized_payload');

  if (threats.length > 0) {
    logger.audit?.('THREAT_DETECTED', { ip: req.ip, path: req.path, threats });
    return res.status(400).json({
      status: 'fail',
      message: 'Request blocked due to security concerns',
      code: 'ERR_SECURITY_VIOLATION',
    });
  }
  next();
};

const auditLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userId: req.user?._id,
    };
    if (res.statusCode >= 400) logger.warn?.('REQUEST_ERROR', logData);
    else if (duration > 1000) logger.warn?.('SLOW_REQUEST', logData);
    else logger.info?.('REQUEST', logData);
  });
  next();
};

module.exports = {
  securityHeaders,
  corsOptions,
  sanitizeRequest,
  threatDetection,
  auditLogger,
};
