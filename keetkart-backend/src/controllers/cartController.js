/**
 * Cart Controller
 */
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError, ValidationError } = require('../utils/AppError');

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('items.product', 'name images price comparePrice quantity isActive slug').populate('items.seller', 'businessName');
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

class CartController {
  getCart = catchAsync(async (req, res) => {
    const cart = await getOrCreateCart(req.user._id);
    ResponseHandler.success(res, cart, 'Cart retrieved');
  });

  addToCart = catchAsync(async (req, res) => {
    const { productId, quantity = 1, variant } = req.body;
    if (!productId) throw new ValidationError('productId is required');

    const product = await Product.findById(productId).populate('seller');
    if (!product || !product.isActive) throw new NotFoundError('Product');
    if (product.quantity < quantity) throw new ValidationError('Insufficient stock');

    const cart = await getOrCreateCart(req.user._id);
    await cart.addItem(product._id, product.seller._id, product.price, quantity, variant || null);
    await cart.populate('items.product', 'name images price comparePrice quantity isActive slug');
    ResponseHandler.success(res, cart, 'Item added to cart');
  });

  updateCartItem = catchAsync(async (req, res) => {
    const { itemId } = req.params;
    const { quantity } = req.body;
    if (!quantity || quantity < 1) throw new ValidationError('Quantity must be at least 1');

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) throw new NotFoundError('Cart');
    await cart.updateQuantity(itemId, quantity);
    await cart.populate('items.product', 'name images price comparePrice quantity isActive slug');
    ResponseHandler.success(res, cart, 'Cart item updated');
  });

  removeFromCart = catchAsync(async (req, res) => {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) throw new NotFoundError('Cart');
    await cart.removeItem(itemId);
    ResponseHandler.success(res, cart, 'Item removed from cart');
  });

  moveToSaved = catchAsync(async (req, res) => {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) throw new NotFoundError('Cart');
    await cart.moveToSaved(itemId);
    ResponseHandler.success(res, cart, 'Item saved for later');
  });

  moveToCart = catchAsync(async (req, res) => {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) throw new NotFoundError('Cart');
    await cart.moveToCart(itemId);
    ResponseHandler.success(res, cart, 'Item moved to cart');
  });

  clearCart = catchAsync(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) await cart.clear();
    ResponseHandler.success(res, null, 'Cart cleared');
  });

  applyCoupon = catchAsync(async (req, res) => {
    const { code } = req.body;
    if (!code) throw new ValidationError('Coupon code is required');

    const Coupon = require('../models/Coupon');

    // Find coupon (case-insensitive)
    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (!coupon) throw new NotFoundError('Coupon not found or invalid');

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product', 'price');
    if (!cart || cart.items.length === 0) throw new ValidationError('Your cart is empty');

    // Calculate cart subtotal
    const cartTotal = cart.items
      .filter(i => !i.isSavedForLater)
      .reduce((sum, item) => sum + item.price * item.quantity, 0);

    // Validate coupon eligibility
    const { valid, message } = coupon.checkEligibility(req.user._id, cartTotal);
    if (!valid) throw new ValidationError(message);

    // Calculate actual discount amount
    const discountAmount = Math.round(coupon.calculateDiscount(cartTotal) * 100) / 100;

    // Save coupon info + discount on cart
    cart.coupon = {
      code: coupon.code,
      couponId: coupon._id,
      discount: discountAmount,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    };
    await cart.save();

    ResponseHandler.success(res, {
      ...cart.toObject(),
      couponSavings: discountAmount,
    }, `Coupon applied! You save ₹${discountAmount.toFixed(2)}`);
  });

  removeCoupon = catchAsync(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) throw new NotFoundError('Cart');
    cart.coupon = undefined;
    await cart.save();
    ResponseHandler.success(res, cart, 'Coupon removed');
  });
}

module.exports = new CartController();
