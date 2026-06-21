/**
 * Category Routes
 */
const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { auth, restrictTo } = require('../middleware/auth');

// Public
router.get('/', categoryController.getCategories);
router.get('/tree', categoryController.getCategoryTree);
router.get('/featured', categoryController.getFeaturedCategories);
router.get('/slug/:slug', categoryController.getCategoryBySlug);
router.get('/:id', categoryController.getCategoryById);

// Admin only
router.use(auth, restrictTo('admin', 'superadmin'));
router.post('/', categoryController.createCategory);
router.patch('/:id', categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);

module.exports = router;