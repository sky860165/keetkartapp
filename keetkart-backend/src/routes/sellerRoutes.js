/**
 * Seller Routes
 */
const express = require('express');
const router = express.Router();
const sellerController = require('../controllers/sellerController');
const { auth, restrictTo } = require('../middleware/auth');
const { sellerLimiter } = require('../middleware/rateLimiter');

// Public routes
router.get('/top', sellerController.getTopSellers);

// Protected routes — auth required below
router.use(auth);

router.post('/register', sellerLimiter, sellerController.register);

// FIX: all static/named paths MUST come BEFORE /:id
// otherwise express treats them as an :id param.

router.get('/dashboard', restrictTo('seller', 'admin', 'superadmin'), sellerController.getDashboard);
router.get('/analytics', restrictTo('seller', 'admin', 'superadmin'), sellerController.getAnalytics);

// BUG FIX: GET /sellers/profile was missing — frontend sellerAPI.getProfile()
// called this but only GET /:id existed (requiring an explicit id).
// Controller already supports req.user.sellerId fallback, just needed the route.
router.get('/profile', restrictTo('seller', 'admin', 'superadmin'), sellerController.getProfile);
router.patch('/profile', restrictTo('seller', 'admin', 'superadmin'), sellerController.updateProfile);

// BUG FIX: seller product management — frontend sellerAPI calls /sellers/products/*
// but those routes didn't exist (product CRUD was only at /products/*).
// Added seller-scoped aliases so the frontend doesn't need changing.
const productController = require('../controllers/productController');
const { uploadMultiple } = require('../middleware/upload');

router.get('/products', restrictTo('seller', 'admin', 'superadmin'), productController.getSellerProducts);
router.post('/products', restrictTo('seller', 'admin', 'superadmin'), uploadMultiple('images', 10), productController.createProduct);
router.patch('/products/:id', restrictTo('seller', 'admin', 'superadmin'), uploadMultiple('images', 10), productController.updateProduct);
router.delete('/products/:id', restrictTo('seller', 'admin', 'superadmin'), productController.deleteProduct);

// BUG FIX: GET /sellers/orders — frontend sellerAPI.getOrders() called this
// but the route didn't exist (seller orders were at /orders/seller/orders).
router.get('/orders', restrictTo('seller', 'admin', 'superadmin'), sellerController.getSellerOrders);

// BUG FIX: GET /sellers/earnings — frontend sellerAPI.getEarnings() called this
// but no earnings endpoint existed at all.
router.get('/earnings', restrictTo('seller', 'admin', 'superadmin'), sellerController.getEarnings);

// Admin only
router.get('/', restrictTo('admin', 'superadmin'), sellerController.getAllSellers);
router.patch('/:id/verify', restrictTo('admin', 'superadmin'), sellerController.verifySeller);
router.patch('/:id/suspend', restrictTo('admin', 'superadmin'), sellerController.suspendSeller);

// Public profile — keep LAST so named routes above don't get caught here
router.get('/:id', sellerController.getProfile);

module.exports = router;
