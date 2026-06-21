/**
 * Authentication Routes
 * Fixed: added /refresh endpoint
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { auth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// Public routes
router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/verify-2fa', authLimiter, authController.verify2FA);
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.patch('/reset-password/:token', authController.resetPassword);
router.get('/verify-email/:token', authController.verifyEmail);

// Token refresh endpoint (used by frontend interceptor)
router.post('/refresh', authController.refreshToken);

// Protected routes
router.use(auth);

router.post('/logout', authController.logout);
router.post('/logout-all', authController.logoutAll);
router.patch('/update-password', authController.updatePassword);
router.post('/setup-2fa', authController.setup2FA);
router.post('/enable-2fa', authController.enable2FA);
router.get('/me', authController.getMe);
router.get('/sessions', authController.getSessions);

module.exports = router;
