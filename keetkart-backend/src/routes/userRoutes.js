/**
 * User Routes
 */
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/profile', userController.getProfile);
router.patch('/profile', userController.updateProfile);
router.patch('/avatar', userController.updateAvatar);

// Addresses
router.get('/addresses', userController.getAddresses);
router.post('/addresses', userController.addAddress);
router.patch('/addresses/:id', userController.updateAddress);
router.delete('/addresses/:id', userController.deleteAddress);
router.patch('/addresses/:id/default', userController.setDefaultAddress);

// Wishlist
router.get('/wishlist', userController.getWishlist);
router.post("/wishlist/:productId", userController.toggleWishlist);   // toggle (add/remove)
router.delete("/wishlist/:productId", userController.removeFromWishlist); // explicit remove

// Notifications
router.get('/notifications', userController.getNotifications);
// BUG FIX: read-all MUST be declared before :id/read — Express matches routes
// top-to-bottom, so with the old order PATCH /notifications/read-all was
// captured by the :id pattern (treating "read-all" as the notification id)
// and the bulk-mark-read handler was never called.
router.patch('/notifications/read-all', userController.markAllNotificationsRead);
router.patch('/notifications/:id/read', userController.markNotificationRead);

module.exports = router;