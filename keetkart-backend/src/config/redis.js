/**
 * Redis Configuration - Graceful Degradation
 * App works without Redis (caching disabled, rate limiting uses memory)
 */
const logger = require('../utils/logger');

let Redis;
try {
  Redis = require('ioredis');
} catch {
  logger.warn('ioredis not found, Redis disabled');
}

class RedisManager {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.defaultTTL = 3600;
  }

  async connect() {
    if (!Redis) {
      logger.warn('⚠️  Redis module not available — caching disabled');
      return null;
    }

    const redisUrl = process.env.REDIS_URL;
    const redisHost = process.env.REDIS_HOST || 'localhost';
    const redisPort = parseInt(process.env.REDIS_PORT) || 6379;

    try {
      this.client = redisUrl
        ? new Redis(redisUrl, { lazyConnect: true, enableOfflineQueue: false })
        : new Redis({
            host: redisHost,
            port: redisPort,
            password: process.env.REDIS_PASSWORD || undefined,
            db: parseInt(process.env.REDIS_DB) || 0,
            lazyConnect: true,
            enableOfflineQueue: false,
            connectTimeout: 3000,
            maxRetriesPerRequest: 1,
          });

      // Try to connect — but don't crash if unavailable
      await this.client.connect().catch(() => null);

      this.client.on('connect', () => {
        this.isConnected = true;
        logger.info('✅ Redis Connected');
      });

      this.client.on('error', (err) => {
        if (this.isConnected) logger.warn('⚠️  Redis Error:', err.message);
        this.isConnected = false;
      });

      // Test connection
      await this.client.ping();
      this.isConnected = true;
      logger.info('✅ Redis Connected');
      return this.client;
    } catch (error) {
      logger.warn(`⚠️  Redis unavailable (${error.message}) — running without cache`);
      this.client = null;
      this.isConnected = false;
      return null;
    }
  }

  async get(key) {
    if (!this.isConnected || !this.client) return null;
    try {
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  }

  async set(key, value, ttl = this.defaultTTL) {
    if (!this.isConnected || !this.client) return false;
    try {
      await this.client.setex(key, ttl, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  async del(key) {
    if (!this.isConnected || !this.client) return false;
    try { await this.client.del(key); return true; } catch { return false; }
  }

  async delPattern(pattern) {
    if (!this.isConnected || !this.client) return false;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) await this.client.del(...keys);
      return true;
    } catch { return false; }
  }

  async increment(key, amount = 1) {
    if (!this.isConnected || !this.client) return null;
    try { return await this.client.incrby(key, amount); } catch { return null; }
  }

  async expire(key, seconds) {
    if (!this.isConnected || !this.client) return false;
    try { return await this.client.expire(key, seconds); } catch { return false; }
  }

  async disconnect() {
    if (this.client && this.isConnected) {
      try { await this.client.quit(); } catch {}
      this.isConnected = false;
      logger.info('Redis Disconnected');
    }
  }
}

module.exports = new RedisManager();
