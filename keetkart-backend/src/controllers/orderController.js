/**
 * Order Controller
 */
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError, ValidationError, AuthorizationError } = require('../utils/AppError');

// BUG FIX #12: Math.random() is not cryptographically secure and can collide
// under high load. Use crypto.randomBytes() for a safe random suffix instead.
const crypto = require('crypto');
const generateOrderNumber = () =>
  `FK${Date.now()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

class OrderController {
  createOrder = catchAsync(async (req, res) => {
    const { addressId, shippingAddress: directAddress, paymentMethod = 'cod' } = req.body;

    // Support both addressId (from saved addresses) and direct shippingAddress object
    let shippingAddress;

    if (addressId) {
      // Fetch from user's saved addresses
      const user = await require('../models/User').findById(req.user._id).select('addresses');
      const savedAddress = user?.addresses?.id(addressId);
      if (!savedAddress) {
        throw new ValidationError('Selected address not found. Please choose a valid address.');
      }
      shippingAddress = {
        name: savedAddress.name,
        phone: savedAddress.phone,
        street: savedAddress.street,
        city: savedAddress.city,
        state: savedAddress.state,
        zipCode: savedAddress.zipCode,
        label: savedAddress.label || 'Home',
      };
    } else if (directAddress && typeof directAddress === 'object') {
      // BUG FIX: no validation was performed on the inline address object.
      // An order with a missing phone/street/city etc. would pass this
      // branch and then blow up at the Mongoose schema layer with an
      // unhelpful CastError instead of a clean 400.
      const required = ['name', 'phone', 'street', 'city', 'state', 'zipCode'];
      const missing = required.filter(f => !directAddress[f]);
      if (missing.length > 0) {
        throw new ValidationError(`shippingAddress is missing required fields: ${missing.join(', ')}`);
      }
      shippingAddress = directAddress;
    } else {
      throw new ValidationError('Shipping address is required');
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      select: 'name images price quantity seller sku isActive',
    });

    if (!cart || cart.items.length === 0) {
      throw new ValidationError('Your cart is empty');
    }

    const activeItems = cart.items.filter(i => !i.isSavedForLater);
    if (activeItems.length === 0) throw new ValidationError('No active items in cart');

    // Build order items
    const orderItems = activeItems.map(item => {
      const product = item.product;
      const subtotal = item.price * item.quantity;
      const tax = Math.round(subtotal * 0.18 * 100) / 100; // 18% GST
      const total = subtotal + tax;
      return {
        product: product._id,
        seller: item.seller,
        name: product.name,
        image: product.images?.[0]?.url || '',
        sku: product.sku || `SKU-${product._id}`,
        price: item.price,
        quantity: item.quantity,
        variant: item.variant,
        subtotal,
        tax,
        discount: 0,
        total,
        sellerEarnings: total * 0.9,
        platformFee: total * 0.1,
      };
    });

    const subtotal = orderItems.reduce((s, i) => s + i.subtotal, 0);
    const tax = orderItems.reduce((s, i) => s + i.tax, 0);
    const total = subtotal + tax;

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      subtotal,
      tax,
      total,
      status: 'pending',
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
    });

    // Clear cart active items
    await cart.clear();

    await order.populate('items.product', 'name images');
    ResponseHandler.created(res, order, 'Order placed successfully');
  });

  getUserOrders = catchAsync(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user._id })
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit))
        .populate('items.product', 'name images slug'),
      Order.countDocuments({ user: req.user._id }),
    ]);

    ResponseHandler.paginated(res, orders, { page: parseInt(page), limit: parseInt(limit), total }, 'Orders retrieved');
  });

  getOrderById = catchAsync(async (req, res) => {
    const isAdmin = ['admin', 'superadmin'].includes(req.user.role);
    // SECURITY FIX: Sellers and buyers don't need each other's phone number
    const userFields = isAdmin ? 'name email phone' : 'name';

    const order = await Order.findById(req.params.id)
      .populate('items.product', 'name images slug')
      .populate('user', userFields);

    if (!order) throw new NotFoundError('Order');

    // Buyers can only see their own orders; sellers/admins can see all
    if (
      order.user._id.toString() !== req.user._id.toString() &&
      !['seller', 'admin', 'superadmin'].includes(req.user.role)
    ) {
      throw new AuthorizationError('Not authorized to view this order');
    }

    ResponseHandler.success(res, order, 'Order retrieved');
  });

  cancelOrder = catchAsync(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new NotFoundError('Order');

    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthorizationError('Not authorized to cancel this order');
    }

    const cancellableStatuses = ['pending', 'confirmed'];
    if (!cancellableStatuses.includes(order.status)) {
      throw new ValidationError(`Cannot cancel order in '${order.status}' status`);
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancellationReason = req.body.reason || 'Cancelled by buyer';
    await order.save();

    ResponseHandler.success(res, order, 'Order cancelled');
  });

  // BUG FIX #4: Frontend called GET /orders/:id/track but no route or handler
  // existed — always returned 404.
  trackOrder = catchAsync(async (req, res) => {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'name images slug')
      .select('orderNumber status paymentStatus shippingAddress items createdAt updatedAt user');

    if (!order) throw new NotFoundError('Order');

    if (
      order.user?.toString() !== req.user._id.toString() &&
      !['seller', 'admin', 'superadmin'].includes(req.user.role)
    ) {
      throw new AuthorizationError('Not authorized to track this order');
    }

    const STATUS_TIMELINE = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    const currentIndex = STATUS_TIMELINE.indexOf(order.status);

    const tracking = {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      shippingAddress: order.shippingAddress,
      timeline: STATUS_TIMELINE.map((s, i) => ({
        status: s,
        label: s.charAt(0).toUpperCase() + s.slice(1),
        completed: i <= currentIndex,
        active: i === currentIndex,
      })),
      estimatedDelivery: order.createdAt
        ? new Date(new Date(order.createdAt).getTime() + 7 * 24 * 60 * 60 * 1000)
        : null,
      items: order.items,
      updatedAt: order.updatedAt,
    };

    ResponseHandler.success(res, tracking, 'Order tracking info retrieved');
  });

  requestReturn = catchAsync(async (req, res) => {

    if (order.user.toString() !== req.user._id.toString()) {
      throw new AuthorizationError('Not authorized');
    }

    if (order.status !== 'delivered') {
      throw new ValidationError('Return can only be requested for delivered orders');
    }

    order.status = 'return_requested';
    order.returnReason = req.body.reason;
    order.returnRequestedAt = new Date();
    await order.save();

    ResponseHandler.success(res, order, 'Return request submitted');
  });

  getSellerOrders = catchAsync(async (req, res) => {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (page - 1) * limit;

    // BUG FIX #9: Previously fell back to req.user._id when sellerId was missing,
    // silently returning empty/wrong results instead of a clear error. Now throws
    // so the seller knows their account linkage is broken and can fix it.
    if (!req.user.sellerId) {
      throw new ValidationError('Seller profile not linked to your account. Please contact support.');
    }
    const filter = { 'items.seller': req.user.sellerId };
    if (status) filter['items.status'] = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit))
        // SECURITY FIX: Sellers only need buyer name, not email/phone
        .populate('user', 'name')
        .populate('items.product', 'name images'),
      Order.countDocuments(filter),
    ]);

    ResponseHandler.paginated(res, orders, { page: parseInt(page), limit: parseInt(limit), total }, 'Seller orders retrieved');
  });

  updateItemStatus = catchAsync(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new NotFoundError('Order');

    const { itemId, status } = req.body;
    if (!itemId || !status) throw new ValidationError('itemId and status are required');

    const item = order.items.id(itemId);
    if (!item) throw new NotFoundError('Order item');

    // SECURITY FIX: Sellers can only update items belonging to them; admins can update any
    const isAdmin = ['admin', 'superadmin'].includes(req.user.role);
    if (!isAdmin) {
      const sellerRef = (req.user.sellerId || req.user._id).toString();
      if (item.seller?.toString() !== sellerRef) {
        throw new AuthorizationError('Not authorized to update this item');
      }
    }

    // Validate allowed status transitions
    const ALLOWED_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled'];
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ValidationError(`Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`);
    }

    item.status = status;
    item.statusHistory = item.statusHistory || [];
    item.statusHistory.push({ status, updatedBy: req.user._id });
    await order.save();

    ResponseHandler.success(res, order, 'Item status updated');
  });
}

module.exports = new OrderController();
