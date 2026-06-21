/**
 * Admin Controller
 * Super admin controls - YOU have full control
 */
const User = require('../models/User');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Order = require('../models/Order');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError, ValidationError } = require('../utils/AppError');
const logger = require('../utils/logger');

class AdminController {
  // Dashboard stats
  getDashboardStats = catchAsync(async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      totalSellers,
      totalProducts,
      totalOrders,
      todayOrders,
      todayRevenue,
      pendingVerifications,
      pendingOrders,
      lowStockProducts,
    ] = await Promise.all([
      User.countDocuments(),
      Seller.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.aggregate([{ $match: { createdAt: { $gte: today }, paymentStatus: 'captured' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Seller.countDocuments({ verificationStatus: 'pending' }),
      Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'processing'] } }),
      Product.countDocuments({ quantity: { $lte: 5 }, isActive: true }),
    ]);

    const stats = {
      users: { total: totalUsers },
      sellers: { total: totalSellers, pending: pendingVerifications },
      products: { total: totalProducts, lowStock: lowStockProducts },
      orders: { total: totalOrders, today: todayOrders, pending: pendingOrders },
      revenue: { today: todayRevenue[0]?.total || 0 },
    };

    ResponseHandler.success(res, stats, 'Dashboard stats retrieved');
  });

  // User management
  getAllUsers = catchAsync(async (req, res) => {
    const { page = 1, limit = 20, search, role, isActive, isBanned } = req.query;
    const filter = {};
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (isBanned !== undefined) filter.isBanned = isBanned === 'true';

    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(parseInt(limit)).select('-password -twoFactorSecret -twoFactorBackupCodes').lean(),
      User.countDocuments(filter),
    ]);

    ResponseHandler.paginated(res, users, { page: parseInt(page), limit: parseInt(limit), total }, 'Users retrieved');
  });

  getUserById = catchAsync(async (req, res) => {
    const user = await User.findById(req.params.id).select('-password -twoFactorSecret -twoFactorBackupCodes');
    if (!user) throw new NotFoundError('User');
    ResponseHandler.success(res, user, 'User retrieved');
  });

  updateUser = catchAsync(async (req, res) => {
    const { isActive, isBanned, role, banReason } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) throw new NotFoundError('User');

    if (isActive !== undefined) user.isActive = isActive;
    if (isBanned !== undefined) {
      user.isBanned = isBanned;
      if (isBanned) {
        user.banReason = banReason;
        user.bannedAt = new Date();
        user.bannedBy = req.user._id;
      }
    }
    if (role) user.role = role;

    await user.save();
    logger.audit('ADMIN_UPDATED_USER', { adminId: req.user._id, userId: user._id, changes: { isActive, isBanned, role } });
    ResponseHandler.success(res, user, 'User updated');
  });

  deleteUser = catchAsync(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new NotFoundError('User');
    if (user.role === 'superadmin') throw new ValidationError('Cannot delete superadmin');

    await user.deleteOne();
    logger.audit('ADMIN_DELETED_USER', { adminId: req.user._id, userId: user._id });
    ResponseHandler.noContent(res, 'User deleted');
  });

  // Product management
  getAllProducts = catchAsync(async (req, res) => {
    const { page = 1, limit = 20, status, search, seller } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) filter.$text = { $search: search };
    if (seller) filter.seller = seller;

    const [products, total] = await Promise.all([
      Product.find(filter).populate('seller', 'businessName').populate('category', 'name').sort('-createdAt').skip((page - 1) * limit).limit(parseInt(limit)).lean(),
      Product.countDocuments(filter),
    ]);

    ResponseHandler.paginated(res, products, { page: parseInt(page), limit: parseInt(limit), total }, 'Products retrieved');
  });

  approveProduct = catchAsync(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw new NotFoundError('Product');

    product.status = 'active';
    product.isActive = true;
    product.approvedAt = new Date();
    product.approvedBy = req.user._id;
    await product.save();

    logger.audit('ADMIN_APPROVED_PRODUCT', { adminId: req.user._id, productId: product._id });
    ResponseHandler.success(res, product, 'Product approved');
  });

  rejectProduct = catchAsync(async (req, res) => {
    const { reason } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) throw new NotFoundError('Product');

    product.status = 'suspended';
    product.isActive = false;
    product.rejectionReason = reason;
    await product.save();

    logger.audit('ADMIN_REJECTED_PRODUCT', { adminId: req.user._id, productId: product._id, reason });
    ResponseHandler.success(res, product, 'Product rejected');
  });

  // Order management
  getAllOrders = catchAsync(async (req, res) => {
    const { page = 1, limit = 20, status, paymentStatus, startDate, endDate } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter).populate('user', 'name email').populate('items.product', 'name').sort('-createdAt').skip((page - 1) * limit).limit(parseInt(limit)).lean(),
      Order.countDocuments(filter),
    ]);

    ResponseHandler.paginated(res, orders, { page: parseInt(page), limit: parseInt(limit), total }, 'Orders retrieved');
  });

  updateOrderStatus = catchAsync(async (req, res) => {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw new NotFoundError('Order');

    await order.updateStatus(status, note, req.user._id);
    logger.audit('ADMIN_UPDATED_ORDER', { adminId: req.user._id, orderId: order._id, status });
    ResponseHandler.success(res, order, 'Order status updated');
  });

  // Fraud review
  getPendingFraudReviews = catchAsync(async (req, res) => {
    const orders = await Order.find({ 'fraudCheck.requiresReview': true, 'fraudCheck.decision': 'pending' })
      .populate('user', 'name email')
      .sort('-createdAt')
      .lean();
    ResponseHandler.success(res, orders, 'Pending fraud reviews retrieved');
  });

  reviewFraud = catchAsync(async (req, res) => {
    const { decision, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw new NotFoundError('Order');

    order.fraudCheck.decision = decision;
    order.fraudCheck.reviewedBy = req.user._id;
    order.fraudCheck.reviewedAt = new Date();
    order.fraudCheck.note = note;

    if (decision === 'rejected') {
      order.status = 'cancelled';
      order.cancellationReason = 'Fraud detected';
    }

    await order.save();
    logger.audit('FRAUD_REVIEW', { adminId: req.user._id, orderId: order._id, decision });
    ResponseHandler.success(res, order, `Fraud review ${decision}`);
  });

  // Settings
  getSettings = catchAsync(async (req, res) => {
    const settings = {
      commission: process.env.SELLER_COMMISSION_RATE,
      payoutCycle: process.env.SELLER_PAYOUT_CYCLE,
      minPayout: process.env.MIN_SELLER_PAYOUT,
      features: {
        enable2FA: process.env.ENABLE_2FA === 'true',
        enableSMS: process.env.ENABLE_SMS_OTP === 'true',
        enableEmailVerify: process.env.ENABLE_EMAIL_VERIFICATION === 'true',
        enableFraud: process.env.ENABLE_FRAUD_DETECTION === 'true',
      },
    };
    ResponseHandler.success(res, settings, 'Settings retrieved');
  });

  updateSettings = catchAsync(async (req, res) => {
    // Update env or database settings
    logger.audit('ADMIN_UPDATED_SETTINGS', { adminId: req.user._id, changes: req.body });
    ResponseHandler.success(res, null, 'Settings updated');
  });
}

module.exports = new AdminController();