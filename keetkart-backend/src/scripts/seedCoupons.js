/**
 * Seed test coupons into database
 * Run: node src/scripts/seedCoupons.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Coupon = require('../models/Coupon');

const testCoupons = [
  {
    code: 'WELCOME10',
    description: '10% off on your first order (max ₹100)',
    discountType: 'percentage',
    discountValue: 10,
    maxDiscountAmount: 100,
    minOrderAmount: 199,
    usageLimit: null,
    perUserLimit: 1,
    isActive: true,
  },
  {
    code: 'FLAT50',
    description: '₹50 flat off on orders above ₹499',
    discountType: 'flat',
    discountValue: 50,
    minOrderAmount: 499,
    usageLimit: 1000,
    perUserLimit: 2,
    isActive: true,
  },
  {
    code: 'FLEET20',
    description: '20% off sitewide (max ₹200)',
    discountType: 'percentage',
    discountValue: 20,
    maxDiscountAmount: 200,
    minOrderAmount: 0,
    usageLimit: 500,
    perUserLimit: 1,
    isActive: true,
  },
  {
    code: 'SAVE100',
    description: '₹100 flat off on orders above ₹999',
    discountType: 'flat',
    discountValue: 100,
    minOrderAmount: 999,
    usageLimit: 200,
    perUserLimit: 1,
    isActive: true,
  },
];

async function seedCoupons() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/keetkart');
    console.log('Connected to MongoDB');

    for (const couponData of testCoupons) {
      await Coupon.findOneAndUpdate(
        { code: couponData.code },
        couponData,
        { upsert: true, new: true }
      );
      console.log(`✅ Coupon seeded: ${couponData.code}`);
    }

    console.log('\n🎉 All test coupons seeded successfully!');
    console.log('Test codes: WELCOME10, FLAT50, FLEET20, SAVE100');
  } catch (err) {
    console.error('Error seeding coupons:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seedCoupons();
