/**
 * Review Model - Advanced
 * Product & Seller reviews with media and helpful votes
 */
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  // Reviewer
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Target (Product or Seller)
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', index: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  orderItem: { type: mongoose.Schema.Types.ObjectId },

  // Rating
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5'],
  },

  // Detailed Ratings
  detailedRatings: {
    quality: { type: Number, min: 1, max: 5 },
    value: { type: Number, min: 1, max: 5 },
    shipping: { type: Number, min: 1, max: 5 },
    packaging: { type: Number, min: 1, max: 5 },
    sellerService: { type: Number, min: 1, max: 5 },
  },

  // Content
  title: { type: String, maxlength: 200, trim: true },
  comment: {
    type: String,
    required: [true, 'Review comment is required'],
    minlength: [10, 'Comment must be at least 10 characters'],
    maxlength: [5000, 'Comment cannot exceed 5000 characters'],
  },
  pros: [{ type: String, maxlength: 200 }],
  cons: [{ type: String, maxlength: 200 }],

  // Media
  images: [{ url: String, order: { type: Number, default: 0 } }],
  videos: [{ url: String, thumbnail: String }],

  // Verification
  isVerifiedPurchase: { type: Boolean, default: false },
  purchaseDate: Date,

  // Helpful
  helpful: {
    count: { type: Number, default: 0 },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },

  // Report
  reports: [{
    reason: { type: String, required: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'reviewed', 'dismissed'], default: 'pending' },
  }],

  // Admin
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  adminResponse: {
    comment: String,
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    respondedAt: Date,
  },

  // AI Analysis
  sentiment: {
    score: Number, // -1 to 1
    label: { type: String, enum: ['positive', 'neutral', 'negative'] },
    keywords: [String],
  },
}, {
  timestamps: true,
});

// Compound Indexes
reviewSchema.index({ user: 1, product: 1 }, { unique: true, partialFilterExpression: { product: { $exists: true } } });
reviewSchema.index({ user: 1, seller: 1 }, { unique: true, partialFilterExpression: { seller: { $exists: true } } });
reviewSchema.index({ product: 1, rating: -1, createdAt: -1 });
reviewSchema.index({ seller: 1, rating: -1, createdAt: -1 });
reviewSchema.index({ isActive: 1, isFeatured: 1, createdAt: -1 });

// Post-save: Update ratings
reviewSchema.post('save', async function() {
  if (this.product) {
    await this.constructor.updateProductRating(this.product);
  }
  if (this.seller) {
    await this.constructor.updateSellerRating(this.seller);
  }
});

// Static Methods
reviewSchema.statics.updateProductRating = async function(productId) {
  const stats = await this.aggregate([
    { $match: { product: productId, isActive: true } },
    { $group: { _id: '$product', avgRating: { $avg: '$rating' }, count: { $sum: 1 }, breakdown: { $push: '$rating' } } },
  ]);

  if (stats.length > 0) {
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    stats[0].breakdown.forEach(r => breakdown[r] = (breakdown[r] || 0) + 1);

    await mongoose.model('Product').findByIdAndUpdate(productId, {
      'ratings.average': Math.round(stats[0].avgRating * 10) / 10,
      'ratings.count': stats[0].count,
      'ratings.breakdown': breakdown,
    });
  }
};

reviewSchema.statics.updateSellerRating = async function(sellerId) {
  const stats = await this.aggregate([
    { $match: { seller: sellerId, isActive: true } },
    { $group: { _id: '$seller', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (stats.length > 0) {
    await mongoose.model('Seller').findByIdAndUpdate(sellerId, {
      'ratings.average': Math.round(stats[0].avgRating * 10) / 10,
      'ratings.count': stats[0].count,
    });
  }
};

module.exports = mongoose.model('Review', reviewSchema);