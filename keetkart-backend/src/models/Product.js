/**
 * Product Model - Advanced Marketplace
 * Multi-seller product with variants, inventory, and analytics
 */
const mongoose = require('mongoose');
const slugify = require('slugify');

const variantOptionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  value: { type: String, required: true },
  sku: { type: String },
  priceAdjustment: { type: Number, default: 0 },
  quantity: { type: Number, default: 0 },
  image: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
}, { _id: true });

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  options: [variantOptionSchema],
}, { _id: true });

const specificationSchema = new mongoose.Schema({
  group: { type: String, default: 'General' },
  name: { type: String, required: true },
  value: { type: String, required: true },
}, { _id: true });

const productSchema = new mongoose.Schema({
  // Ownership
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Seller',
    required: true,
    index: true,
  },

  // Basic Info
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [200, 'Name cannot exceed 200 characters'],
    index: true,
  },
  slug: {
    type: String,
    unique: true,
    index: true,
  },
  brand: {
    type: String,
    trim: true,
    maxlength: [100, 'Brand cannot exceed 100 characters'],
    index: true,
  },
  model: { type: String, trim: true },
  mpn: { type: String, trim: true }, // Manufacturer Part Number

  // Descriptions
  description: {
    type: String,
    required: [true, 'Description is required'],
    minlength: [10, 'Description must be at least 10 characters'],
    maxlength: [10000, 'Description cannot exceed 10000 characters'],
  },
  shortDescription: {
    type: String,
    maxlength: [500, 'Short description cannot exceed 500 characters'],
    default: '',
  },
  highlights: [{ type: String, maxlength: 200 }],

  // Pricing
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  comparePrice: {
    type: Number,
    min: [0, 'Compare price cannot be negative'],
    default: 0,
  },
  costPrice: {
    type: Number,
    min: [0, 'Cost price cannot be negative'],
    select: false,
  },
  currency: { type: String, default: 'INR' },

  // Inventory
  sku: {
    type: String,
    required: [true, 'SKU is required'],
    trim: true,
    index: true,
  },
  barcode: { type: String, trim: true, index: true },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity cannot be negative'],
    default: 0,
  },
  trackInventory: { type: Boolean, default: true },
  lowStockThreshold: { type: Number, default: 5 },
  maxOrderQuantity: { type: Number, default: 10 },
  allowBackorders: { type: Boolean, default: false },

  // Media
  images: [{
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  }],
  videos: [{
    url: { type: String, required: true },
    thumbnail: { type: String, default: '' },
    title: { type: String, default: '' },
  }],

  // Category
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required'],
    index: true,
  },
  subcategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],

  // Variants
  variants: [variantSchema],
  hasVariants: { type: Boolean, default: false },

  // Specifications
  specifications: [specificationSchema],

  // SEO
  metaTitle: { type: String, trim: true, maxlength: 60, default: '' },
  metaDescription: { type: String, trim: true, maxlength: 160, default: '' },
  metaKeywords: [{ type: String, trim: true, lowercase: true }],

  // Shipping
  weight: { value: { type: Number, default: 0 }, unit: { type: String, enum: ['kg', 'g', 'lb', 'oz'], default: 'kg' }},
  dimensions: { length: Number, width: Number, height: Number, unit: { type: String, enum: ['cm', 'in', 'mm'], default: 'cm' }},
  shippingClass: { type: String, default: 'standard', enum: ['standard', 'express', 'heavy', 'fragile'] },
  freeShipping: { type: Boolean, default: false },

  // Status
  status: {
    type: String,
    enum: ['draft', 'pending', 'active', 'inactive', 'out_of_stock', 'discontinued', 'suspended'],
    default: 'draft',
    index: true,
  },
  isActive: { type: Boolean, default: false, index: true },
  isFeatured: { type: Boolean, default: false, index: true },
  isNewArrival: { type: Boolean, default: false, index: true },
  isBestSeller: { type: Boolean, default: false, index: true },

  // Ratings
  ratings: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0, min: 0 },
    breakdown: { 5: { type: Number, default: 0 }, 4: { type: Number, default: 0 }, 3: { type: Number, default: 0 }, 2: { type: Number, default: 0 }, 1: { type: Number, default: 0 } },
  },

  // Sales Analytics
  salesCount: { type: Number, default: 0, min: 0 },
  viewCount: { type: Number, default: 0, min: 0 },
  wishlistCount: { type: Number, default: 0, min: 0 },

  // Tags
  tags: [{ type: String, trim: true, lowercase: true, index: true }],

  // Warranty
  warranty: {
    available: { type: Boolean, default: false },
    period: { type: Number, default: 0 }, // months
    type: { type: String, enum: ['manufacturer', 'seller', 'extended'], default: 'manufacturer' },
    description: { type: String, default: '' },
  },

  // Return Policy
  returnPolicy: {
    accepted: { type: Boolean, default: true },
    days: { type: Number, default: 7 },
    conditions: { type: String, default: '' },
  },

  // Admin
  approvedAt: Date,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: String,
  adminNotes: [{ note: String, createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, createdAt: { type: Date, default: Date.now } }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Compound Indexes
productSchema.index({ seller: 1, status: 1, createdAt: -1 });
productSchema.index({ category: 1, isActive: 1, price: 1 });
productSchema.index({ isActive: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ isActive: 1, isBestSeller: 1, salesCount: -1 });
productSchema.index({ isActive: 1, isNewArrival: 1, createdAt: -1 });
productSchema.index({ tags: 1 });
productSchema.index({ brand: 1, isActive: 1 });
productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text', 'specifications.value': 'text' });

// Pre-save: Generate slug
productSchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true, remove: /[*+~.()\'"!:@]/g });
    if (!this.metaTitle) this.metaTitle = this.name.substring(0, 60);
    if (!this.metaDescription) this.metaDescription = this.shortDescription || this.description.substring(0, 160);
  }
  next();
});

// Virtuals
productSchema.virtual('inStock').get(function() {
  return !this.trackInventory || this.quantity > 0;
});

productSchema.virtual('isLowStock').get(function() {
  return this.trackInventory && this.quantity > 0 && this.quantity <= this.lowStockThreshold;
});

productSchema.virtual('discountPercentage').get(function() {
  if (!this.comparePrice || this.comparePrice <= this.price) return 0;
  return Math.round(((this.comparePrice - this.price) / this.comparePrice) * 100);
});

productSchema.virtual('primaryImage').get(function() {
  const primary = this.images.find(img => img.isPrimary);
  return primary ? primary.url : (this.images[0]?.url || '');
});

// Instance Methods
productSchema.methods.decrementQuantity = async function(amount = 1) {
  if (!this.trackInventory) return true;
  if (this.quantity < amount && !this.allowBackorders) throw new Error('Insufficient stock');
  this.quantity = Math.max(0, this.quantity - amount);
  if (this.quantity === 0) this.status = 'out_of_stock';
  await this.save();
  return true;
};

productSchema.methods.incrementView = function() {
  return this.constructor.updateOne({ _id: this._id }, { $inc: { viewCount: 1 } });
};

// Static Methods
productSchema.statics.getFeatured = function(limit = 12) {
  return this.find({ isFeatured: true, isActive: true })
    .sort({ salesCount: -1, 'ratings.average': -1 })
    .limit(limit)
    .select('name slug brand price comparePrice images ratings salesCount')
    .lean();
};

productSchema.statics.getBestSellers = function(limit = 12) {
  return this.find({ isBestSeller: true, isActive: true })
    .sort({ salesCount: -1 })
    .limit(limit)
    .select('name slug brand price comparePrice images ratings salesCount')
    .lean();
};

productSchema.statics.getNewArrivals = function(limit = 12) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return this.find({ createdAt: { $gte: thirtyDaysAgo }, isActive: true })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('name slug brand price comparePrice images ratings createdAt')
    .lean();
};

productSchema.statics.search = function(query, options = {}) {
  const { page = 1, limit = 20, sort = { score: { $meta: 'textScore' } } } = options;
  return this.find(
    { $text: { $search: query }, isActive: true },
    { score: { $meta: 'textScore' } }
  )
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .select('name slug brand price comparePrice images ratings seller')
    .populate('seller', 'businessName logo')
    .lean();
};

module.exports = mongoose.model('Product', productSchema);