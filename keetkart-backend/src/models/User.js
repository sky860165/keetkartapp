/**
 * User Model - Advanced
 * Multi-role system: Buyer, Seller, Admin, SuperAdmin
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const SecurityUtils = require('../utils/security');

const addressSchema = new mongoose.Schema({
  label: { type: String, default: 'Home', enum: ['Home', 'Work', 'Other'] },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  street: { type: String, required: true },
  apartment: { type: String, default: '' },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  country: { type: String, default: 'India' },
  landmark: { type: String, default: '' },
  isDefault: { type: Boolean, default: false },
  isVerified: { type: Boolean, default: false },
}, { _id: true });

const userSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    index: true,
  },
  phone: {
    type: String,
    trim: true,
    match: [/^\+?[1-9]\d{9,14}$/, 'Please provide a valid phone number'],
    index: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
  },
  passwordConfirm: {
    type: String,
    required: [true, 'Please confirm your password'],
    validate: {
      validator: function(el) {
        return el === this.password;
      },
      message: 'Passwords do not match',
    },
  },

  // Role System
  role: {
    type: String,
    enum: ['buyer', 'seller', 'admin', 'superadmin'],
    default: 'buyer',
    index: true,
  },
  roles: [{
    type: String,
    enum: ['buyer', 'seller', 'admin', 'superadmin'],
  }],
  // BUG FIX: links a seller-role user back to their Seller document.
  // Without this, req.user.sellerId is always undefined and every
  // seller-scoped query (products, orders, dashboard) silently falls
  // back to the wrong id (the User's own _id instead of the Seller's).
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Seller',
    default: null,
    index: true,
  },

  // Profile
  avatar: { type: String, default: '' },
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },

  // Verification
  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },
  isIdentityVerified: { type: Boolean, default: false },
  verificationStatus: {
    type: String,
    enum: ['pending', 'in_review', 'verified', 'rejected'],
    default: 'pending',
  },

  // 2FA
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, select: false },
  // BUG FIX: authService.verify2FA accesses `.code` and `.used` on each
  // backup-code entry, but the schema was an array of plain strings —
  // there's no `.code` or `.used` property on a string, so backup code
  // verification always silently failed even with a valid code.
  twoFactorBackupCodes: [{
    code: { type: String, required: true },
    used: { type: Boolean, default: false },
    _id: false,
  }],

  // Security
  passwordChangedAt: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  phoneVerificationCode: String,
  phoneVerificationExpires: Date,

  // Login Security
  loginAttempts: { type: Number, default: 0 },
  lockUntil: Date,
  lastLogin: Date,
  lastLoginIP: String,
  lastLoginDevice: String,
  lastLoginLocation: String,

  // Active Sessions
  sessions: [{
    tokenId: String,
    // BUG FIX #11: device was declared as String but authService.getDeviceInfo()
    // returns an object { userAgent, platform }. Mongoose coerced it to
    // "[object Object]" silently. Declared as a proper sub-schema instead.
    device: {
      userAgent: { type: String, default: '' },
      platform: { type: String, enum: ['mobile', 'desktop'], default: 'desktop' },
    },
    ip: String,
    location: String,
    createdAt: { type: Date, default: Date.now },
    expiresAt: Date,
    isActive: { type: Boolean, default: true },
  }],

  // Addresses
  addresses: [addressSchema],

  // BUG FIX: userController.js (getWishlist/toggleWishlist/removeFromWishlist)
  // referenced this field but it was never declared on the schema. With
  // Mongoose 8's strictPopulate default, populate('wishlist', ...) would
  // throw "Cannot populate path `wishlist` because it is not in your schema."
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],

  // BUG FIX: userController.js (getNotifications/markNotificationRead/
  // markAllNotificationsRead) expected a top-level notifications inbox
  // array with subdocuments (.id() lookups, isRead flag), but no such
  // field existed — only the unrelated preferences.notifications toggle
  // object did. Without this, those endpoints silently did nothing.
  notifications: [{
    type: { type: String, enum: ['order', 'promo', 'system', 'review', 'payment'], default: 'system' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: String,
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  }],

  // Preferences
  preferences: {
    language: { type: String, default: 'en' },
    currency: { type: String, default: 'INR' },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false },
    },
  },

  // Status
  isActive: { type: Boolean, default: true },
  isBanned: { type: Boolean, default: false },
  banReason: String,
  bannedAt: Date,
  bannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Metadata
  metadata: {
    signupSource: { type: String, enum: ['web', 'android', 'ios', 'referral'] },
    referralCode: String,
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },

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
userSchema.index({ email: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'metadata.referralCode': 1 });
userSchema.index({ createdAt: -1 });

// Virtual: Account age in days
userSchema.virtual('accountAge').get(function() {
  return Math.floor((Date.now() - this.createdAt.getTime()) / (1000 * 60 * 60 * 24));
});

// Pre-save: Hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12);
  this.passwordConfirm = undefined;
  next();
});

// Pre-save: Update passwordChangedAt
userSchema.pre('save', function(next) {
  if (!this.isModified('password') || this.isNew) return next();
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

// Instance Methods
// BUG FIX: method was defined with 1 parameter but every call site passes 2:
//   user.correctPassword(candidate, user.password)
// The second arg (hashedPassword) was silently ignored, making bcrypt.compare
// always compare against undefined — which always returns false — so every
// login attempt appeared to have a wrong password.
userSchema.methods.correctPassword = async function(candidatePassword, hashedPassword) {
  return await bcrypt.compare(candidatePassword, hashedPassword);
};

userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = SecurityUtils.hashToken(resetToken);
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  return resetToken;
};

userSchema.methods.createEmailVerificationToken = function() {
  const verifyToken = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = SecurityUtils.hashToken(verifyToken);
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
  return verifyToken;
};

userSchema.methods.createPhoneVerificationCode = function() {
  const code = crypto.randomInt(100000, 1000000).toString();
  this.phoneVerificationCode = SecurityUtils.hashToken(code);
  this.phoneVerificationExpires = Date.now() + 10 * 60 * 1000;
  return code;
};

userSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.incLoginAttempts = async function() {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 };
  }
  return this.updateOne(updates);
};

userSchema.methods.hasRole = function(role) {
  return this.roles.includes(role) || this.role === role;
};

userSchema.methods.addRole = async function(role) {
  if (!this.roles.includes(role)) {
    this.roles.push(role);
    await this.save();
  }
};

userSchema.methods.removeRole = async function(role) {
  this.roles = this.roles.filter(r => r !== role);
  if (this.role === role) {
    this.role = this.roles[0] || 'buyer';
  }
  await this.save();
};

// Static Methods
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findActive = function(query = {}) {
  return this.find({ ...query, isActive: true, isBanned: false });
};

module.exports = mongoose.model('User', userSchema);