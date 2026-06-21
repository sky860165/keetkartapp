/**
 * Seller Model
 * Complete seller profile with verification, ratings, and analytics
 */
const mongoose = require('mongoose');

const bankDetailsSchema = new mongoose.Schema({
  accountHolderName: { type: String, required: true },
  accountNumber: { type: String, required: true, select: false },
  ifscCode: { type: String, required: true },
  bankName: { type: String, required: true },
  branchName: String,
  accountType: { type: String, enum: ['savings', 'current'], default: 'current' },
  isVerified: { type: Boolean, default: false },
}, { _id: true });

const documentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['gst', 'pan', 'aadhaar', 'business_license', 'incorporation_certificate', 'trademark', 'other'],
    required: true,
  },
  number: { type: String, required: true },
  documentUrl: { type: String, required: true },
  verifiedAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
  rejectionReason: String,
}, { _id: true, timestamps: true });

const sellerSchema = new mongoose.Schema({
  // Link to User
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },

  // Business Info
  businessName: {
    type: String,
    required: [true, 'Business name is required'],
    trim: true,
    maxlength: [100, 'Business name cannot exceed 100 characters'],
  },
  businessEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  businessPhone: {
    type: String,
    required: true,
    trim: true,
  },
  businessType: {
    type: String,
    enum: ['individual', 'proprietorship', 'partnership', 'llp', 'private_limited', 'public_limited', 'trust', 'ngo'],
    required: true,
  },
  businessDescription: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },

  // Branding
  logo: { type: String, default: '' },
  banner: { type: String, default: '' },
  brandColor: { type: String, default: '#4F46E5' },

  // Address
  businessAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, default: 'India' },
  },

  // Documents
  documents: [documentSchema],

  // Bank Details
  bankDetails: bankDetailsSchema,

  // GST
  gstNumber: { type: String, trim: true, uppercase: true },
  gstVerified: { type: Boolean, default: false },

  // PAN
  panNumber: { type: String, trim: true, uppercase: true },
  panVerified: { type: Boolean, default: false },

  // Verification
  verificationStatus: {
    type: String,
    enum: ['pending', 'in_review', 'verified', 'rejected', 'suspended'],
    default: 'pending',
    index: true,
  },
  verifiedAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: String,

  // Ratings & Reviews
  ratings: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0, min: 0 },
    breakdown: {
      5: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      1: { type: Number, default: 0 },
    },
  },

  // Performance Metrics
  metrics: {
    totalProducts: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    totalCustomers: { type: Number, default: 0 },
    returnRate: { type: Number, default: 0 },
    cancellationRate: { type: Number, default: 0 },
    avgShippingTime: { type: Number, default: 0 }, // in hours
    responseTime: { type: Number, default: 0 }, // in minutes
  },

  // Commission
  commissionRate: {
    type: Number,
    default: 2.5, // percentage
    min: 0,
    max: 50,
  },
  customCommission: { type: Boolean, default: false },

  // Payout
  payoutMethod: {
    type: String,
    enum: ['bank_transfer', 'upi', 'wallet'],
    default: 'bank_transfer',
  },
  payoutFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'biweekly', 'monthly'],
    default: 'weekly',
  },
  minPayoutAmount: { type: Number, default: 500 },
  currentBalance: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  totalPayouts: { type: Number, default: 0 },
  pendingPayout: { type: Number, default: 0 },

  // Status
  isActive: { type: Boolean, default: false },
  isPremium: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },

  // Policies
  returnPolicy: {
    accepted: { type: Boolean, default: true },
    days: { type: Number, default: 7 },
    conditions: { type: String, default: '' },
  },
  shippingPolicy: {
    freeShippingAbove: { type: Number, default: 500 },
    standardShippingCharge: { type: Number, default: 50 },
    processingTime: { type: Number, default: 24 }, // hours
  },

  // Suspension
  suspensionHistory: [{
    reason: String,
    suspendedAt: { type: Date, default: Date.now },
    suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    liftedAt: Date,
    liftedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],

  // Admin Notes
  adminNotes: [{
    note: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
sellerSchema.index({ user: 1 });
sellerSchema.index({ verificationStatus: 1, isActive: 1 });
sellerSchema.index({ 'ratings.average': -1 });
sellerSchema.index({ isFeatured: 1, isActive: 1 });
sellerSchema.index({ businessName: 'text', businessDescription: 'text' });

// Virtual: Seller rating percentage
sellerSchema.virtual('ratingPercentage').get(function() {
  if (this.ratings.count === 0) return 0;
  return (this.ratings.average / 5) * 100;
});

// Virtual: Seller tier
sellerSchema.virtual('tier').get(function() {
  if (this.metrics.totalOrders >= 10000 && this.ratings.average >= 4.5) return 'platinum';
  if (this.metrics.totalOrders >= 5000 && this.ratings.average >= 4.0) return 'gold';
  if (this.metrics.totalOrders >= 1000 && this.ratings.average >= 3.5) return 'silver';
  return 'bronze';
});

// Instance Methods
sellerSchema.methods.updateRating = async function(rating) {
  const oldCount = this.ratings.count;
  const oldAverage = this.ratings.average;

  this.ratings.count += 1;
  this.ratings.average = ((oldAverage * oldCount) + rating) / this.ratings.count;
  this.ratings.breakdown[rating] += 1;

  await this.save();
};

sellerSchema.methods.addEarnings = async function(amount) {
  this.currentBalance += amount;
  this.totalEarnings += amount;
  await this.save();
};

sellerSchema.methods.processPayout = async function(amount) {
  if (this.currentBalance < amount) {
    throw new Error('Insufficient balance');
  }
  this.currentBalance -= amount;
  this.pendingPayout += amount;
  await this.save();
};

sellerSchema.methods.completePayout = async function(amount) {
  this.pendingPayout -= amount;
  this.totalPayouts += amount;
  await this.save();
};

// Static Methods
sellerSchema.statics.getTopSellers = function(limit = 10) {
  return this.find({ isActive: true, verificationStatus: 'verified' })
    .sort({ 'ratings.average': -1, 'metrics.totalOrders': -1 })
    .limit(limit)
    .select('businessName logo ratings metrics tier')
    .lean();
};

sellerSchema.statics.getFeaturedSellers = function(limit = 6) {
  return this.find({ isFeatured: true, isActive: true, verificationStatus: 'verified' })
    .sort({ 'ratings.average': -1 })
    .limit(limit)
    .select('businessName logo banner ratings metrics')
    .lean();
};

module.exports = mongoose.model('Seller', sellerSchema);