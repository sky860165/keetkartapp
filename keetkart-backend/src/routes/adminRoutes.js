/**
 * Admin Routes - YOU have FULL CONTROL
 */
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const sellerController = require('../controllers/sellerController');
const { auth, restrictTo } = require('../middleware/auth');
const { adminLimiter } = require('../middleware/rateLimiter');

// BUG FIX #5: adminLimiter was imported but never applied — all admin
// endpoints were unprotected from brute-force scraping.
router.use(auth, restrictTo('admin', 'superadmin'), adminLimiter);

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Users
router.get('/users', adminController.getAllUsers);
router.get('/users/:id', adminController.getUserById);
router.patch('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

// BUG FIX #3: Frontend called PATCH /admin/users/:id/ban and /unban but
// those routes didn't exist — only the generic PATCH /admin/users/:id did.
// Added dedicated ban/unban routes that delegate to updateUser with the
// correct payload so the frontend calls resolve correctly.
router.patch('/users/:id/ban', (req, res, next) => {
  req.body = { isBanned: true, banReason: req.body.reason };
  return adminController.updateUser(req, res, next);
});
router.patch('/users/:id/unban', (req, res, next) => {
  req.body = { isBanned: false };
  return adminController.updateUser(req, res, next);
});

// Products
router.get('/products', adminController.getAllProducts);
router.patch('/products/:id/approve', adminController.approveProduct);
router.patch('/products/:id/reject', adminController.rejectProduct);

// Orders
router.get('/orders', adminController.getAllOrders);
router.patch('/orders/:id/status', adminController.updateOrderStatus);

// BUG FIX #2: Frontend adminAPI called GET /admin/sellers and
// PATCH /admin/sellers/:id/verify but neither route existed on the backend.
// Seller management belongs here (admin scope) so adding the routes and
// delegating to the existing sellerController handlers.
router.get('/sellers', sellerController.getAllSellers);
router.patch('/sellers/:id/verify', sellerController.verifySeller);

// Fraud
router.get('/fraud/pending', adminController.getPendingFraudReviews);
router.patch('/fraud/:id/review', adminController.reviewFraud);

// Settings
router.get('/settings', adminController.getSettings);
router.patch('/settings', adminController.updateSettings);

module.exports = router;