/**
 * Cart Model - Advanced
 * Multi-seller cart with saved items
 */
const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  variant: { name: String, value: String, sku: String },
  price: { type: Number, required: true },
  addedAt: { type: Date, default: Date.now },
  isSavedForLater: { type: Boolean, default: false },
}, { _id: true });

const cartSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  items: [cartItemSchema],
  coupon: {
    code: String,
    couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
    discount: Number,
    // BUG FIX #8: enum had 'fixed' and 'free_shipping' which don't exist on the
    // Coupon model (only 'percentage' and 'flat' do). Mismatched values would
    // pass Cart validation but corrupt the stored coupon data.
    discountType: { type: String, enum: ['percentage', 'flat'] },
    discountValue: Number,
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller' },
    minOrderValue: { type: Number, default: 0 },
  },
  lastActivity: { type: Date, default: Date.now },
}, {
  timestamps: true,
});

// Indexes
cartSchema.index({ user: 1 });
cartSchema.index({ lastActivity: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 }); // 60 days

// Virtuals
cartSchema.virtual('itemCount').get(function() {
  return this.items.filter(i => !i.isSavedForLater).reduce((sum, item) => sum + item.quantity, 0);
});

cartSchema.virtual('subtotal').get(function() {
  return this.items.filter(i => !i.isSavedForLater).reduce((sum, item) => sum + (item.price * item.quantity), 0);
});

cartSchema.virtual('sellerGroups').get(function() {
  const groups = {};
  this.items.filter(i => !i.isSavedForLater).forEach(item => {
    const sid = item.seller.toString();
    if (!groups[sid]) groups[sid] = { seller: item.seller, items: [], subtotal: 0 };
    groups[sid].items.push(item);
    groups[sid].subtotal += item.price * item.quantity;
  });
  return Object.values(groups);
});

// Instance Methods
cartSchema.methods.addItem = async function(productId, sellerId, price, quantity = 1, variant = null) {
  const existing = this.items.find(i => 
    i.product.toString() === productId.toString() && 
    (!variant || (i.variant?.name === variant.name && i.variant?.value === variant.value))
  );

  if (existing && !existing.isSavedForLater) {
    existing.quantity += quantity;
  } else {
    this.items.push({ product: productId, seller: sellerId, price, quantity, variant });
  }
  this.lastActivity = new Date();
  await this.save();
  return this;
};

cartSchema.methods.moveToSaved = async function(itemId) {
  const item = this.items.id(itemId);
  if (item) item.isSavedForLater = true;
  this.lastActivity = new Date();
  await this.save();
};

cartSchema.methods.moveToCart = async function(itemId) {
  const item = this.items.id(itemId);
  if (item) item.isSavedForLater = false;
  this.lastActivity = new Date();
  await this.save();
};

cartSchema.methods.removeItem = async function(itemId) {
  this.items = this.items.filter(i => i._id.toString() !== itemId.toString());
  this.lastActivity = new Date();
  await this.save();
};

cartSchema.methods.updateQuantity = async function(itemId, quantity) {
  const item = this.items.id(itemId);
  if (!item) throw new Error('Item not found');
  if (quantity <= 0) return this.removeItem(itemId);
  item.quantity = quantity;
  this.lastActivity = new Date();
  await this.save();
};

cartSchema.methods.clear = async function() {
  this.items = [];
  this.coupon = undefined;
  this.lastActivity = new Date();
  await this.save();
};

module.exports = mongoose.model('Cart', cartSchema);