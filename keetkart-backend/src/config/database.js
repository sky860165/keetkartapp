/**
 * Advanced Database Configuration
 * Multi-tenant MongoDB with replica set support
 */
const mongoose = require('mongoose');
const logger = require('../utils/logger');

class DatabaseManager {
  constructor() {
    this.connections = new Map();
    this.defaultConnection = null;
  }

  async connect(uri = process.env.MONGODB_URI, options = {}) {
    if (!uri) {
      throw new Error('MONGODB_URI is not defined');
    }

    const defaultOptions = {
      maxPoolSize: parseInt(process.env.DB_MAX_POOL_SIZE) || 50,
      minPoolSize: parseInt(process.env.DB_MIN_POOL_SIZE) || 10,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 60000,
      heartbeatFrequencyMS: 10000,
      retryWrites: true,
      w: 'majority',
      readPreference: 'primaryPreferred',
      family: 4,
      autoIndex: process.env.NODE_ENV !== 'production',
    };

    const mergedOptions = { ...defaultOptions, ...options };

    try {
      const connection = await mongoose.connect(uri, mergedOptions);
      this.defaultConnection = connection;

      logger.info(`✅ MongoDB Connected: ${connection.connection.host}`);
      logger.info(`   Database: ${connection.connection.name}`);
      logger.info(`   Pool Size: ${mergedOptions.maxPoolSize}`);

      this.setupEventListeners(connection);

      return connection;
    } catch (error) {
      logger.error('❌ MongoDB Connection Failed:', error.message);
      throw error;
    }
  }

  setupEventListeners(connection) {
    connection.connection.on('error', (err) => {
      logger.error('MongoDB Error:', err);
    });

    connection.connection.on('disconnected', () => {
      logger.warn('⚠️ MongoDB Disconnected');
    });

    connection.connection.on('reconnected', () => {
      logger.info('✅ MongoDB Reconnected');
    });

    connection.connection.on('reconnectFailed', () => {
      logger.error('❌ MongoDB Reconnect Failed');
      process.exit(1);
    });

    // Graceful shutdown
    process.on('SIGINT', () => this.gracefulShutdown());
    process.on('SIGTERM', () => this.gracefulShutdown());
  }

  async gracefulShutdown() {
    logger.info('Shutting down database connections...');
    await mongoose.connection.close();
    logger.info('Database connections closed');
    process.exit(0);
  }

  getHealthStatus() {
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    return {
      state: states[mongoose.connection.readyState] || 'unknown',
      readyState: mongoose.connection.readyState,
      host: mongoose.connection.host,
      name: mongoose.connection.name,
    };
  }

  async transaction(callback) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const result = await callback(session);
      await session.commitTransaction();
      return result;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}

module.exports = new DatabaseManager();