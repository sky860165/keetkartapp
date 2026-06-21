/**
 * Order Routes
 */
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { auth, restrictTo } = require('../middleware/auth');
const { orderLimiter } = require('../middleware/rateLimiter');

router.use(auth);

// Seller routes MUST come before /:id to avoid 'seller' being treated as an id
router.get('/seller/orders', restrictTo('seller', 'admin', 'superadmin'), orderController.getSellerOrders);
router.patch('/seller/:id/status', restrictTo('seller', 'admin', 'superadmin'), orderController.updateItemStatus);

// Buyer routes
router.post('/', orderLimiter, orderController.createOrder);
router.get('/my-orders', orderController.getUserOrders);
router.get('/:id', orderController.getOrderById);
router.get('/:id/track', orderController.trackOrder);
router.patch('/:id/cancel', orderController.cancelOrder);
router.patch('/:id/return', orderController.requestReturn);

module.exports = router;
