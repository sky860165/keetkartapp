/**
 * Payment Controller
 * Supports: COD (no OTP), UPI / Card / Net Banking (email OTP required)
 * Razorpay + Stripe integration ready
 */
const Order = require('../models/Order');
const PaymentOTP = require('../models/PaymentOTP');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError, ValidationError, AuthenticationError } = require('../utils/AppError');
const logger = require('../utils/logger');

// Payment methods that need OTP verification
const OTP_REQUIRED_METHODS = ['upi', 'card', 'netbanking'];

class PaymentController {

  // ─────────────────────────────────────────────
  // STEP 1: Send OTP (only for online payments)
  // POST /api/v2/payments/send-otp
  // ─────────────────────────────────────────────
  sendPaymentOTP = catchAsync(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw new ValidationError('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    // Only the buyer can request OTP for their own order
    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthenticationError('Not authorized for this order');
    }

    // COD doesn't need OTP
    if (!OTP_REQUIRED_METHODS.includes(order.paymentMethod)) {
      throw new ValidationError('OTP is only required for online payments (UPI, Card, Net Banking)');
    }

    if (order.paymentStatus === 'captured') {
      throw new ValidationError('This order has already been paid');
    }

    // Delete any previous unverified OTP for this user
    await PaymentOTP.deleteMany({ user: req.user._id, isVerified: false });

    // Generate fresh OTP
    const { raw, hashed } = PaymentOTP.generateOTP();

    await PaymentOTP.create({
      user: req.user._id,
      otpHash: hashed,
      amount: order.total,
      paymentMethod: order.paymentMethod,
    });

    // Send OTP via email
    const emailService = require('../utils/emailService');
    await emailService.sendPaymentOTP(
      req.user.email,
      req.user.name,
      raw,
      order.total,
      order.paymentMethod
    );

    logger.info(`Payment OTP sent to ${req.user.email} for order ${orderId}`);

    ResponseHandler.success(res, {
      message: `OTP sent to ${req.user.email}`,
      email: req.user.email.replace(/(.{2}).*(@.*)/, '$1****$2'), // mask email
      expiresIn: '10 minutes',
    }, 'OTP sent successfully');
  });

  // ─────────────────────────────────────────────
  // STEP 2: Verify OTP & confirm payment
  // POST /api/v2/payments/verify-otp
  // ─────────────────────────────────────────────
  verifyPaymentOTP = catchAsync(async (req, res) => {
    const { orderId, otp } = req.body;
    if (!orderId || !otp) throw new ValidationError('orderId and otp are required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthenticationError('Not authorized for this order');
    }

    if (order.paymentStatus === 'captured') {
      throw new ValidationError('This order has already been paid');
    }

    // Find the active OTP record
    const otpRecord = await PaymentOTP.findOne({
      user: req.user._id,
      paymentMethod: order.paymentMethod,
      isVerified: false,
    });

    if (!otpRecord) {
      throw new AuthenticationError('OTP expired or not found. Please request a new OTP.');
    }

    // Verify
    const result = otpRecord.verify(otp.toString().trim());
    await otpRecord.save();

    if (!result.ok) {
      // If too many attempts, delete the record
      if (otpRecord.attempts >= 3) await otpRecord.deleteOne();
      throw new AuthenticationError(result.reason);
    }

    // OTP verified — confirm the order payment
    order.paymentStatus = 'captured';
    order.paymentDetails.transactionId = `OTP_VERIFIED_${Date.now()}`;
    order.paymentDetails.paidAt = new Date();
    order.status = 'confirmed';
    await order.save();

    // Clean up OTP record
    await otpRecord.deleteOne();

    logger.info(`Payment verified via OTP for order ${orderId} by user ${req.user._id}`);

    await order.populate('items.product', 'name images');
    ResponseHandler.success(res, order, 'Payment verified successfully! Order confirmed.');
  });

  // ─────────────────────────────────────────────
  // Resend OTP
  // POST /api/v2/payments/resend-otp
  // ─────────────────────────────────────────────
  resendPaymentOTP = catchAsync(async (req, res) => {
    // Reuse sendPaymentOTP logic
    return this.sendPaymentOTP(req, res);
  });

  // ─────────────────────────────────────────────
  // COD Confirmation (no OTP needed)
  // POST /api/v2/payments/confirm-cod
  // ─────────────────────────────────────────────
  confirmCOD = catchAsync(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw new ValidationError('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthenticationError('Not authorized for this order');
    }

    if (order.paymentMethod !== 'cod') {
      throw new ValidationError('This endpoint is only for Cash on Delivery orders');
    }

    // COD — just confirm the order, payment will be collected on delivery
    order.status = 'confirmed';
    order.paymentStatus = 'pending'; // stays pending until delivery
    await order.save();

    logger.info(`COD order ${orderId} confirmed`);
    ResponseHandler.success(res, order, 'Order confirmed! Pay cash when your order arrives.');
  });

  // ─────────────────────────────────────────────
  // Razorpay Integration
  // ─────────────────────────────────────────────
  createRazorpayOrder = catchAsync(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw new ValidationError('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    // SECURITY FIX: Ensure the requesting user owns this order
    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthenticationError('Not authorized for this order');
    }

    try {
      const Razorpay = require('razorpay');
      const rzp = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });

      const rzpOrder = await rzp.orders.create({
        amount: Math.round(order.total * 100), // paise
        currency: 'INR',
        receipt: order.orderNumber,
        notes: { orderId: order._id.toString(), userId: req.user._id.toString() },
      });

      ResponseHandler.success(res, {
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        orderNumber: order.orderNumber,
      }, 'Razorpay order created');

    } catch (err) {
      logger.warn('Razorpay not configured or failed:', err.message);
      // Dev fallback stub
      ResponseHandler.success(res, {
        razorpayOrderId: `rzp_stub_${Date.now()}`,
        amount: Math.round(order.total * 100),
        currency: 'INR',
        keyId: 'rzp_test_stub',
        orderNumber: order.orderNumber,
        _stub: true,
      }, 'Razorpay stub (configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env)');
    }
  });

  verifyRazorpayPayment = catchAsync(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id) {
      throw new ValidationError('Missing Razorpay payment details');
    }

    // Signature verification
    const crypto = require('crypto');
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'stub')
      .update(body)
      .digest('hex');

    // BUG FIX #6: Signature was only verified in production — staging/dev
    // accepted any signature, allowing fake payment confirmations.
    // Always verify if RAZORPAY_KEY_SECRET is configured.
    if (process.env.RAZORPAY_KEY_SECRET && expectedSig !== razorpay_signature) {
      logger.warn(`Razorpay signature mismatch for order ${orderId}`);
      throw new AuthenticationError('Invalid payment signature. Payment not verified.');
    }

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    order.paymentStatus = 'captured';
    order.paymentDetails.transactionId = razorpay_payment_id;
    order.paymentDetails.paidAt = new Date();
    order.status = 'confirmed';
    await order.save();

    logger.info(`Razorpay payment verified for order ${orderId}`);
    ResponseHandler.success(res, { verified: true, orderId }, 'Payment verified');
  });

  // Razorpay Webhook
  razorpayWebhook = catchAsync(async (req, res) => {
    const crypto = require('crypto');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret) {
      const sig = req.headers['x-razorpay-signature'];
      const expected = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');
      if (sig !== expected) {
        logger.warn('Invalid Razorpay webhook signature');
        return res.status(400).json({ status: 'invalid_signature' });
      }
    }

    const event = req.body.event;
    logger.info(`Razorpay webhook: ${event}`);

    if (event === 'payment.captured') {
      const paymentId = req.body.payload?.payment?.entity?.id;
      const receipt = req.body.payload?.payment?.entity?.order_id;
      if (receipt) {
        await Order.findOneAndUpdate(
          { orderNumber: receipt },
          { paymentStatus: 'captured', 'paymentDetails.transactionId': paymentId, 'paymentDetails.paidAt': new Date(), status: 'confirmed' }
        );
      }
    }

    res.status(200).json({ status: 'ok' });
  });

  // ─────────────────────────────────────────────
  // Stripe Integration
  // ─────────────────────────────────────────────
  createStripeIntent = catchAsync(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw new ValidationError('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    // SECURITY FIX: Ensure the requesting user owns this order
    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthenticationError('Not authorized for this order');
    }

    try {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      const intent = await stripe.paymentIntents.create({
        amount: Math.round(order.total * 100),
        currency: 'inr',
        automatic_payment_methods: { enabled: true },
        metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
      });

      ResponseHandler.success(res, {
        clientSecret: intent.client_secret,
        amount: order.total,
      }, 'Stripe intent created');

    } catch (err) {
      logger.warn('Stripe not configured or failed:', err.message);
      ResponseHandler.success(res, {
        clientSecret: `pi_stub_${Date.now()}_secret_stub`,
        amount: order.total,
        _stub: true,
      }, 'Stripe stub (configure STRIPE_SECRET_KEY in .env)');
    }
  });

  confirmStripePayment = catchAsync(async (req, res) => {
    const { paymentIntentId, orderId } = req.body;
    if (!paymentIntentId || !orderId) throw new ValidationError('paymentIntentId and orderId required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    // In production: verify with Stripe API that intent is succeeded
    if (process.env.STRIPE_SECRET_KEY && process.env.NODE_ENV === 'production') {
      try {
        const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
        const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
        if (intent.status !== 'succeeded') {
          throw new AuthenticationError('Stripe payment not yet succeeded');
        }
      } catch (err) {
        throw new AuthenticationError(`Stripe verification failed: ${err.message}`);
      }
    }

    order.paymentStatus = 'captured';
    order.paymentDetails.transactionId = paymentIntentId;
    order.paymentDetails.paidAt = new Date();
    order.status = 'confirmed';
    await order.save();

    logger.info(`Stripe payment confirmed for order ${orderId}`);
    ResponseHandler.success(res, { confirmed: true, orderId }, 'Stripe payment confirmed');
  });

  // Stripe Webhook
  stripeWebhook = catchAsync(async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;
    if (endpointSecret) {
      try {
        const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
      } catch (err) {
        logger.warn('Stripe webhook signature failed:', err.message);
        return res.status(400).json({ error: 'Invalid signature' });
      }
    } else {
      event = req.body;
    }

    logger.info(`Stripe webhook: ${event.type}`);

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, {
          paymentStatus: 'captured',
          'paymentDetails.transactionId': intent.id,
          'paymentDetails.paidAt': new Date(),
          status: 'confirmed',
        });
      }
    }

    res.status(200).json({ received: true });
  });

  // ─────────────────────────────────────────────
  // Refund
  // ─────────────────────────────────────────────
  refundPayment = catchAsync(async (req, res) => {
    const { orderId, reason } = req.body;
    if (!orderId) throw new ValidationError('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    if (!['captured', 'confirmed'].includes(order.paymentStatus)) {
      throw new ValidationError('Only paid orders can be refunded');
    }

    // In production: trigger actual refund via Razorpay/Stripe
    order.paymentStatus = 'refunded';
    order.paymentDetails.refundReason = reason || 'Refund requested';
    order.paymentDetails.paidAt = order.paymentDetails.paidAt || new Date();
    order.status = 'cancelled';
    await order.save();

    logger.info(`Refund initiated for order ${orderId}`);
    ResponseHandler.success(res, { orderId, refunded: true, refundedAt: new Date() }, 'Refund initiated successfully');
  });
}

module.exports = new PaymentController();
