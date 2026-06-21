/**
 * Payment Routes
 * COD: no OTP needed
 * UPI / Card / Net Banking: email OTP verification required
 */
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { auth, restrictTo } = require('../middleware/auth');

// ── Webhooks (NO auth — verified by gateway signature) ──
router.post('/webhook/razorpay', paymentController.razorpayWebhook);
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), paymentController.stripeWebhook);

// ── All routes below require login ──
router.use(auth);

// OTP Flow (UPI / Card / Net Banking)
router.post('/send-otp',    paymentController.sendPaymentOTP);
router.post('/verify-otp',  paymentController.verifyPaymentOTP);
router.post('/resend-otp',  paymentController.resendPaymentOTP);

// COD (no OTP)
router.post('/confirm-cod', paymentController.confirmCOD);

// Razorpay
router.post('/razorpay/order',  paymentController.createRazorpayOrder);
router.post('/razorpay/verify', paymentController.verifyRazorpayPayment);

// Stripe
router.post('/stripe/intent',  paymentController.createStripeIntent);
router.post('/stripe/confirm', paymentController.confirmStripePayment);

// SECURITY FIX: Refund restricted to admin/superadmin only
router.post('/refund', restrictTo('admin', 'superadmin'), paymentController.refundPayment);

module.exports = router;
