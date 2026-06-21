/**
 * Keetkart Backend Server
 * Express + MongoDB + Optional Redis
 */
require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const database = require('./config/database');
const redis = require('./config/redis');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter, authLimiter, ipBlocker } = require('./middleware/rateLimiter');
const {
  securityHeaders,
  corsOptions,
  sanitizeRequest,
  threatDetection,
  auditLogger,
} = require('./middleware/security');

const routes = require('./routes');

const app = express();

// ==================== SECURITY MIDDLEWARE ====================
app.use(securityHeaders);
app.use(require('cors')(corsOptions));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(require('express-mongo-sanitize')());
app.use(require('xss-clean')());
app.use(
  require('hpp')({
    whitelist: ['price', 'rating', 'quantity', 'sort', 'page', 'limit', 'category', 'brand'],
  })
);
app.use(compression());
app.use(sanitizeRequest);
app.use(threatDetection);
app.use(auditLogger);
app.use(ipBlocker);

// Rate limiting
app.use('/api/', apiLimiter);
app.use('/api/v2/auth/', authLimiter);

// BUG FIX: serve uploaded product images — without this, the URLs built
// in productService.js (BASE_URL + /uploads/...) would 404
app.use('/uploads', express.static(require('path').join(process.cwd(), 'uploads')));

// ==================== HEALTH CHECKS ====================
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Keetkart API is running',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    redis: redis.isConnected ? 'connected' : 'unavailable (cache disabled)',
  });
});

app.get('/health/db', async (req, res) => {
  const dbHealth = database.getHealthStatus();
  res.status(200).json({
    status: 'success',
    database: dbHealth,
    redis: redis.isConnected ? 'connected' : 'unavailable',
    timestamp: new Date().toISOString(),
  });
});

// ==================== API ROUTES ====================
app.use('/', routes);

// ==================== 404 HANDLER ====================
app.all('*', (req, res) => {
  res.status(404).json({
    status: 'fail',
    message: `Cannot find ${req.originalUrl} on this server`,
    code: 'ERR_NOT_FOUND',
  });
});

// ==================== ERROR HANDLER ====================
app.use(errorHandler);

// ==================== SERVER START ====================
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // MongoDB is required
    await database.connect();

    // Redis is optional — warn but don't crash
    await redis.connect().catch((err) => {
      logger.warn('Redis unavailable, continuing without cache:', err.message);
    });

    const server = app.listen(PORT, () => {
      logger.info(`🚀 Keetkart running on http://localhost:${PORT} [${process.env.NODE_ENV}]`);
      logger.info(`📡 API: http://localhost:${PORT}/api/v2`);
      logger.info(`💚 Health: http://localhost:${PORT}/health`);
      logger.info(`🔴 Redis: ${redis.isConnected ? 'Connected' : 'Unavailable (cache off)'}`);
    });

    process.on('unhandledRejection', (err) => {
      logger.error('UNHANDLED REJECTION:', err);
      server.close(() => process.exit(1));
    });

    process.on('SIGTERM', () => {
      logger.info('SIGTERM — graceful shutdown...');
      server.close(async () => {
        await database.disconnect();
        await redis.disconnect();
        process.exit(0);
      });
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
