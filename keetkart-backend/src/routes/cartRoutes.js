/**
 * Cart Routes
 */
const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/', cartController.getCart);
router.post('/items', cartController.addToCart);
router.patch('/items/:itemId', cartController.updateCartItem);
router.delete('/items/:itemId', cartController.removeFromCart);
router.post('/items/:itemId/save', cartController.moveToSaved);
router.post('/items/:itemId/move-to-cart', cartController.moveToCart);
router.delete('/', cartController.clearCart);
router.post('/apply-coupon', cartController.applyCoupon);
router.delete('/coupon', cartController.removeCoupon);

module.exports = router;