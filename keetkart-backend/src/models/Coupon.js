/**
 * Coupon Model
 */
const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String, default: '' },
    discountType: {
      type: String,
      // BUG FIX: Cart.coupon.discountType enum includes 'fixed' and
      // 'free_shipping', but Coupon only allowed 'percentage'|'flat'.
      // cartController.applyCoupon copies coupon.discountType straight
      // onto cart.coupon.discountType — so any coupon whose type is
      // 'fixed' or 'free_shipping' would pass Coupon validation at
      // creation but then silently fail the Cart schema validator when
      // the coupon is applied. Align the two enums.
      enum: ['percentage', 'flat', 'fixed', 'free_shipping'],
      required: true,
    },
    discountValue: {
      type: Number,
      required: [true, 'Discount value is required'],
      min: [0, 'Discount cannot be negative'],
    },
    // For percentage coupons — cap the max discount amount
    maxDiscountAmount: {
      type: Number,
      default: null, // null = no cap
    },
    minOrderAmount: {
      type: Number,
      default: 0, // 0 = no minimum
    },
    usageLimit: {
      type: Number,
      default: null, // null = unlimited
    },
    usedCount: {
      type: Number,
      default: 0,
    },
    // Per-user usage limit
    perUserLimit: {
      type: Number,
      default: 1,
    },
    usedBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        usedAt: { type: Date, default: Date.now },
      },
    ],
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null }, // null = never expires
  },
  { timestamps: true }
);

// Calculate discount amount for a given cart total
couponSchema.methods.calculateDiscount = function (cartTotal) {
  // BUG FIX: 'fixed' is a valid discountType (see enum above) but was
  // not handled here, causing it to fall through to the percentage branch
  // and calculate a nonsensical % discount on a flat-value coupon.
  if (this.discountType === 'flat' || this.discountType === 'fixed') {
    return Math.min(this.discountValue, cartTotal); // can't discount more than cart total
  }
  if (this.discountType === 'free_shipping') {
    return 0; // shipping discount handled separately
  }
  // percentage
  const discount = (cartTotal * this.discountValue) / 100;
  if (this.maxDiscountAmount) {
    return Math.min(discount, this.maxDiscountAmount);
  }
  return discount;
};

// Check if a coupon is valid for a given user and cart total
// BUG FIX: this was named `validate`, which collides with and silently
// overrides Mongoose's built-in Document#validate() — the method that
// enforces required/enum/min/max rules on save(). That meant schema
// validation was completely disabled for Coupon documents.
couponSchema.methods.checkEligibility = function (userId, cartTotal) {
  if (!this.isActive) return { valid: false, message: 'This coupon is no longer active' };

  if (this.expiresAt && new Date() > this.expiresAt) {
    return { valid: false, message: 'This coupon has expired' };
  }

  if (this.usageLimit !== null && this.usedCount >= this.usageLimit) {
    return { valid: false, message: 'This coupon has reached its usage limit' };
  }

  if (cartTotal < this.minOrderAmount) {
    return {
      valid: false,
      message: `Minimum order of ₹${this.minOrderAmount} required for this coupon`,
    };
  }

  const userUsage = this.usedBy.filter((u) => u.user.toString() === userId.toString()).length;
  if (userUsage >= this.perUserLimit) {
    return { valid: false, message: 'You have already used this coupon' };
  }

  return { valid: true };
};

module.exports = mongoose.model('Coupon', couponSchema);
