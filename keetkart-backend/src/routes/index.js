/**
 * API Routes Index
 * All routes centralized
 */
const express = require('express');

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const sellerRoutes = require('./sellerRoutes');
const adminRoutes = require('./adminRoutes');
const categoryRoutes = require('./categoryRoutes');
const productRoutes = require('./productRoutes');
const orderRoutes = require('./orderRoutes');
const cartRoutes = require('./cartRoutes');
const reviewRoutes = require('./reviewRoutes');
const paymentRoutes = require('./paymentRoutes');
const searchRoutes = require('./searchRoutes');
const homeRoutes = require('./homeRoutes');

const router = express.Router();

const API_VERSION = process.env.API_VERSION || 'v2';
const prefix = `/api/${API_VERSION}`;

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Keetkart Advanced API is running',
    version: API_VERSION,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    features: {
      aiSearch: true,
      autoComplete: true,
      trendingProducts: true,
      personalizedRecommendations: true,
      fraudDetection: true,
      multiPayment: true,
      sellerMarketplace: true,
    },
  });
});

// Home/Dashboard
router.use(`${prefix}/home`, homeRoutes);

// API Routes
router.use(`${prefix}/auth`, authRoutes);
router.use(`${prefix}/users`, userRoutes);
router.use(`${prefix}/sellers`, sellerRoutes);
router.use(`${prefix}/admin`, adminRoutes);
router.use(`${prefix}/categories`, categoryRoutes);
router.use(`${prefix}/products`, productRoutes);
router.use(`${prefix}/orders`, orderRoutes);
router.use(`${prefix}/cart`, cartRoutes);
router.use(`${prefix}/reviews`, reviewRoutes);
router.use(`${prefix}/payments`, paymentRoutes);
router.use(`${prefix}/search`, searchRoutes);

module.exports = router;