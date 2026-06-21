/**
 * PaymentOTP Model
 * Stores hashed OTPs for online payment verification
 * Auto-deletes after 10 minutes via TTL index
 */
const mongoose = require('mongoose');
const crypto = require('crypto');

const paymentOTPSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Hashed OTP — never store raw OTP in DB
  otpHash: {
    type: String,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  paymentMethod: {
    type: String,
    enum: ['upi', 'card', 'netbanking'],
    required: true,
  },
  // How many wrong attempts
  attempts: {
    type: Number,
    default: 0,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  // Auto-delete after 10 minutes
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600, // 10 minutes in seconds
  },
});

// Static: generate a 6-digit OTP and return both raw + hashed
// SECURITY FIX: use crypto.randomInt() instead of Math.random() — this OTP
// gates real payment confirmation, so it needs a cryptographically secure
// source of randomness (matches the same fix already applied in
// utils/security.js's generateOTP, which this flow wasn't using).
paymentOTPSchema.statics.generateOTP = function () {
  const raw = String(crypto.randomInt(100000, 1000000)); // always 6 digits
  const hashed = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hashed };
};

// Instance: verify a raw OTP against stored hash
paymentOTPSchema.methods.verify = function (rawOTP) {
  if (this.isVerified) return { ok: false, reason: 'OTP already used' };
  if (this.attempts >= 3) return { ok: false, reason: 'Too many incorrect attempts. Request a new OTP.' };

  const hashed = crypto.createHash('sha256').update(rawOTP).digest('hex');
  if (hashed !== this.otpHash) {
    this.attempts += 1;
    return { ok: false, reason: `Incorrect OTP. ${3 - this.attempts} attempt(s) remaining.` };
  }

  this.isVerified = true;
  return { ok: true };
};

module.exports = mongoose.model('PaymentOTP', paymentOTPSchema);
