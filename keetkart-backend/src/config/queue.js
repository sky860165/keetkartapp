/**
 * Bull Queue Configuration
 * Background job processing
 */
const Queue = require('bull');
const logger = require('../utils/logger');

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

const createQueue = (name) => {
  const queue = new Queue(name, { redis: redisConfig });

  queue.on('completed', (job) => {
    logger.info(`✅ Job ${job.id} completed in queue ${name}`);
  });

  queue.on('failed', (job, err) => {
    logger.error(`❌ Job ${job.id} failed in queue ${name}:`, err.message);
  });

  queue.on('stalled', (job) => {
    logger.warn(`⚠️ Job ${job.id} stalled in queue ${name}`);
  });

  return queue;
};

const queues = {
  email: createQueue('email'),
  notification: createQueue('notification'),
  order: createQueue('order'),
  inventory: createQueue('inventory'),
  payout: createQueue('payout'),
  report: createQueue('report'),
  imageProcessing: createQueue('image-processing'),
};

module.exports = queues;