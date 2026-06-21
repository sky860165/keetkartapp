/**
 * Order Model - Advanced Marketplace
 * Multi-seller order with split payments
 */
const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true },
  name: { type: String, required: true },
  image: { type: String, required: true },
  sku: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  variant: { name: String, value: String, sku: String },

  // Pricing breakdown
  subtotal: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },

  // Seller earnings
  sellerEarnings: { type: Number, required: true },
  platformFee: { type: Number, default: 0 },

  // Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'],
    default: 'pending',
  },
  statusHistory: [{
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],

  // Shipping
  trackingNumber: String,
  carrier: String,
  shippedAt: Date,
  deliveredAt: Date,
  estimatedDelivery: Date,

  // Return
  returnReason: String,
  returnRequestedAt: Date,
  returnApprovedAt: Date,
  returnRejectedReason: String,
}, { _id: true });

const sellerSplitSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true },
  items: [{ type: mongoose.Schema.Types.ObjectId }],
  subtotal: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  shipping: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  sellerEarnings: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
    default: 'pending',
  },
  payoutStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
  },
  payoutId: String,
}, { _id: true });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true, index: true },

  // Buyer
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

  // Items
  items: [orderItemSchema],
  sellerSplits: [sellerSplitSchema],

  // Pricing
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, default: 0, min: 0 },
  shippingCost: { type: Number, default: 0, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  coupon: {
    code: String,
    discount: Number,
    discountType: { type: String, enum: ['percentage', 'fixed', 'free_shipping'] },
  },
  total: { type: Number, required: true, min: 0 },

  // Shipping Address
  shippingAddress: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    apartment: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, default: 'India' },
    landmark: String,
  },

  // Billing Address
  billingAddress: {
    name: String,
    phone: String,
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'India' },
  },

  // Payment
  paymentMethod: {
    type: String,
    enum: ['cod', 'card', 'upi', 'netbanking', 'wallet', 'emi', 'paylater'],
    required: true,
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded', 'cancelled'],
    default: 'pending',
  },
  paymentDetails: {
    transactionId: String,
    paymentGateway: { type: String, enum: ['stripe', 'razorpay', 'paypal', 'cod'] },
    paidAt: Date,
    refundAmount: { type: Number, default: 0 },
    refundReason: String,
    refundTransactions: [{
      amount: Number,
      transactionId: String,
      reason: String,
      createdAt: { type: Date, default: Date.now },
    }],
  },

  // Fraud Check
  fraudCheck: {
    score: { type: Number, default: 0 },
    level: { type: String, enum: ['minimal', 'low', 'medium', 'high', 'critical'], default: 'minimal' },
    factors: [{ type: String }],
    requiresReview: { type: Boolean, default: false },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    note: String,
    decision: { type: String, enum: ['approved', 'rejected', 'pending'], default: 'pending' },
  },

  // Order Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'completed'],
    default: 'pending',
    index: true,
  },
  statusHistory: [{
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],

  // Invoice
  invoice: {
    number: String,
    url: String,
    generatedAt: Date,
  },

  // Notes
  customerNote: String,
  adminNote: String,

  // Cancellation
  cancelledAt: Date,
  cancellationReason: String,
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Return
  returnReason: String,
  returnRequestedAt: Date,

  // Timestamps
}, {
  timestamps: true,
});

// Indexes
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ 'items.seller': 1, status: 1 });
orderSchema.index({ 'fraudCheck.requiresReview': 1 });

// Pre-save: Generate order number
orderSchema.pre('save', async function(next) {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = 'FK';
    const timestamp = date.getTime().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.orderNumber = `${prefix}${timestamp}${random}`;
  }

  if (this.isNew || this.isModified('status')) {
    this.statusHistory.push({ status: this.status, timestamp: new Date() });
  }
  next();
});

// Instance Methods
orderSchema.methods.updateStatus = async function(newStatus, note, updatedBy) {
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered'],
    delivered: ['return_requested', 'completed'],
    return_requested: ['returned', 'cancelled'],
    cancelled: [],
    returned: [],
    completed: [],
  };

  if (!validTransitions[this.status]?.includes(newStatus)) {
    throw new Error(`Cannot transition from ${this.status} to ${newStatus}`);
  }

  this.status = newStatus;
  this.statusHistory.push({ status: newStatus, timestamp: new Date(), note, updatedBy });

  if (newStatus === 'shipped') this.items.forEach(i => { if (!i.shippedAt) i.shippedAt = new Date(); });
  if (newStatus === 'delivered') this.items.forEach(i => { if (!i.deliveredAt) i.deliveredAt = new Date(); });
  if (newStatus === 'cancelled') this.cancelledAt = new Date();

  await this.save();
  return this;
};

// Static Methods
orderSchema.statics.getUserOrders = function(userId, options = {}) {
  const { page = 1, limit = 10, status } = options;
  const query = { user: userId };
  if (status) query.status = status;

  return this.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('items.product', 'name slug images')
    .populate('items.seller', 'businessName')
    .lean();
};

orderSchema.statics.getSellerOrders = function(sellerId, options = {}) {
  const { page = 1, limit = 20, status } = options;
  const query = { 'items.seller': sellerId };
  if (status) query['items.status'] = status;

  return this.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('user', 'name email')
    .populate('items.product', 'name slug images')
    .lean();
};

module.exports = mongoose.model('Order', orderSchema);