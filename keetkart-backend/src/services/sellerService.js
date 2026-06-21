/**
 * Seller Service
 * Complete seller management with verification and analytics
 */
const Seller = require('../models/Seller');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { NotFoundError, ConflictError, ValidationError, AuthorizationError } = require('../utils/AppError');
const { HTTP_STATUS } = require('../constants/httpStatus');
const logger = require('../utils/logger');
const redis = require('../config/redis');
const queues = require('../config/queue');

class SellerService {
  // Register as seller
  async registerSeller(userId, sellerData) {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError('User');

    // Check if already a seller
    const existingSeller = await Seller.findOne({ user: userId });
    if (existingSeller) {
      throw new ConflictError('You are already registered as a seller');
    }

    // Create seller profile
    const seller = await Seller.create({
      user: userId,
      ...sellerData,
      verificationStatus: 'pending',
    });

    // Update user roles
    await user.addRole('seller');

    // BUG FIX: link the new Seller document's id back onto the User
    // so req.user.sellerId resolves correctly everywhere it's used
    // (sellerController, orderController, productService, etc.)
    user.sellerId = seller._id;
    await user.save({ validateBeforeSave: false });

    // Send verification request to admin queue
    // BUG FIX: queue.add() requires Redis; the rest of the app treats Redis
    // as optional (see config/redis.js), but this call wasn't guarded and
    // would crash seller registration entirely if Redis was unavailable.
    await queues.notification.add('seller_verification_request', {
      sellerId: seller._id,
      businessName: seller.businessName,
    }).catch((err) => logger.warn('Failed to queue seller_verification_request notification:', err.message));

    logger.audit('SELLER_REGISTERED', { userId, sellerId: seller._id, businessName: seller.businessName });

    return seller;
  }

  // Get seller profile
  async getSellerProfile(sellerId) {
    const cacheKey = `seller:profile:${sellerId}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const seller = await Seller.findById(sellerId)
      .populate('user', 'name email phone avatar')
      .populate('documents.verifiedBy', 'name')
      .lean();

    if (!seller) throw new NotFoundError('Seller');

    await redis.set(cacheKey, seller, 1800);
    return seller;
  }

  // Update seller profile
  async updateSellerProfile(sellerId, userId, updateData) {
    const seller = await Seller.findById(sellerId);
    if (!seller) throw new NotFoundError('Seller');

    // Only owner or admin can update
    if (seller.user.toString() !== userId.toString()) {
      throw new AuthorizationError('You can only update your own seller profile');
    }

    // Prevent updating critical fields directly
    delete updateData.verificationStatus;
    delete updateData.isActive;
    delete updateData.currentBalance;
    delete updateData.totalEarnings;

    Object.assign(seller, updateData);
    await seller.save();

    await redis.del(`seller:profile:${sellerId}`);

    return seller;
  }

  // Upload documents
  async uploadDocument(sellerId, documentData) {
    const seller = await Seller.findById(sellerId);
    if (!seller) throw new NotFoundError('Seller');

    seller.documents.push(documentData);
    await seller.save();

    // Notify admin
    await queues.notification.add('document_uploaded', {
      sellerId,
      documentType: documentData.type,
    }).catch((err) => logger.warn('Failed to queue document_uploaded notification:', err.message));

    return seller;
  }

  // Get seller dashboard
  async getDashboard(sellerId) {
    const cacheKey = `seller:dashboard:${sellerId}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const [totalProducts, activeProducts, totalOrders, pendingOrders, revenue] = await Promise.all([
      Product.countDocuments({ seller: sellerId }),
      Product.countDocuments({ seller: sellerId, isActive: true }),
      Order.countDocuments({ 'items.seller': sellerId }),
      Order.countDocuments({ 'items.seller': sellerId, status: { $in: ['pending', 'confirmed', 'processing'] } }),
      Order.aggregate([
        { $match: { 'items.seller': sellerId, status: { $in: ['delivered', 'completed'] } } },
        { $unwind: '$items' },
        { $match: { 'items.seller': sellerId } },
        { $group: { _id: null, total: { $sum: '$items.sellerEarnings' } } },
      ]),
    ]);

    const dashboard = {
      products: { total: totalProducts, active: activeProducts },
      orders: { total: totalOrders, pending: pendingOrders },
      revenue: revenue[0]?.total || 0,
      recentOrders: await Order.find({ 'items.seller': sellerId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'name')
        .select('orderNumber status total createdAt')
        .lean(),
      topProducts: await Product.find({ seller: sellerId })
        .sort({ salesCount: -1 })
        .limit(5)
        .select('name slug salesCount viewCount ratings')
        .lean(),
    };

    await redis.set(cacheKey, dashboard, 300); // 5 min cache
    return dashboard;
  }

  // Get seller analytics
  async getAnalytics(sellerId, period = '30d') {
    // BUG FIX: parseInt('30d') returns NaN because of the trailing 'd'.
    // Use parseInt with radix, then fall back to 30 if the result is NaN.
    const days = parseInt(period, 10) || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const analytics = await Order.aggregate([
      { $match: { 'items.seller': sellerId, createdAt: { $gte: startDate } } },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenue: { $sum: '$items.sellerEarnings' },
          units: { $sum: '$items.quantity' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return analytics;
  }

  // Admin: Verify seller
  async verifySeller(sellerId, adminId, status, reason = '') {
    const seller = await Seller.findById(sellerId);
    if (!seller) throw new NotFoundError('Seller');

    seller.verificationStatus = status;
    seller.verifiedAt = status === 'verified' ? new Date() : undefined;
    seller.verifiedBy = adminId;
    if (status === 'rejected') seller.rejectionReason = reason;
    seller.isActive = status === 'verified';

    await seller.save();

    // Update user
    const user = await User.findById(seller.user);
    if (status === 'verified') {
      await user.addRole('seller');
    }
    // BUG FIX: ensure the User<->Seller link exists regardless of path
    if (!user.sellerId || user.sellerId.toString() !== seller._id.toString()) {
      user.sellerId = seller._id;
      await user.save({ validateBeforeSave: false });
    }

    // Send notification
    await queues.notification.add('seller_verification_result', {
      userId: seller.user,
      status,
      reason,
    }).catch((err) => logger.warn('Failed to queue seller_verification_result notification:', err.message));

    logger.audit('SELLER_VERIFIED', { sellerId, adminId, status });

    return seller;
  }

  // Admin: Suspend seller
  async suspendSeller(sellerId, adminId, reason) {
    const seller = await Seller.findById(sellerId);
    if (!seller) throw new NotFoundError('Seller');

    seller.isActive = false;
    seller.verificationStatus = 'suspended';
    seller.suspensionHistory.push({
      reason,
      suspendedBy: adminId,
    });

    await seller.save();

    // Deactivate all products
    await Product.updateMany({ seller: sellerId }, { isActive: false, status: 'suspended' });

    logger.audit('SELLER_SUSPENDED', { sellerId, adminId, reason });

    return seller;
  }

  // Admin: Get all sellers
  async getAllSellers(query = {}) {
    const { page = 1, limit = 20, status, search, sort = '-createdAt' } = query;

    const filter = {};
    if (status) filter.verificationStatus = status;
    if (search) {
      filter.$or = [
        { businessName: { $regex: search, $options: 'i' } },
        { businessEmail: { $regex: search, $options: 'i' } },
        { gstNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const [sellers, total] = await Promise.all([
      Seller.find(filter)
        .populate('user', 'name email phone')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .lean(),
      Seller.countDocuments(filter),
    ]);

    return {
      data: sellers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get top sellers
  async getTopSellers(limit = 10) {
    const cacheKey = `sellers:top:${limit}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const sellers = await Seller.getTopSellers(limit);
    await redis.set(cacheKey, sellers, 3600);
    return sellers;
  }
}

module.exports = new SellerService();