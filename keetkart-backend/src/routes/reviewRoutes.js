/**
 * Review Routes
 */
const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { auth, restrictTo } = require('../middleware/auth');

// Public
router.get('/product/:productId', reviewController.getProductReviews);
router.get('/seller/:sellerId', reviewController.getSellerReviews);

// Protected
router.use(auth);

router.post('/product/:productId', reviewController.createProductReview);
router.post('/seller/:sellerId', reviewController.createSellerReview);
router.patch('/:id/helpful', reviewController.markHelpful);
router.patch('/:id', reviewController.updateReview);
router.delete('/:id', reviewController.deleteReview);
router.post('/:id/report', reviewController.reportReview);

// Admin
router.patch('/:id/admin-response', restrictTo('admin', 'superadmin'), reviewController.addAdminResponse);
router.patch('/:id/approve', restrictTo('admin', 'superadmin'), reviewController.approveReview);
router.patch('/:id/feature', restrictTo('admin', 'superadmin'), reviewController.featureReview);

module.exports = router;