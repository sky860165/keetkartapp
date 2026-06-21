/**
 * Product Routes
 */
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { auth, restrictTo } = require('../middleware/auth');
const { uploadMultiple } = require('../middleware/upload');

// Public
router.get('/', productController.getProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/best-sellers', productController.getBestSellers);
router.get('/new-arrivals', productController.getNewArrivals);
router.get('/slug/:slug', productController.getProductBySlug);
router.get('/:id', productController.getProductById);

// Protected
router.use(auth);

// Seller routes
router.post('/', restrictTo('seller', 'admin', 'superadmin'), uploadMultiple('images', 10), productController.createProduct);
router.patch('/:id', restrictTo('seller', 'admin', 'superadmin'), uploadMultiple('images', 10), productController.updateProduct);
router.delete('/:id', restrictTo('seller', 'admin', 'superadmin'), productController.deleteProduct);

module.exports = router;