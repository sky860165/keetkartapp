/**
 * Seller Controller
 * Handles seller HTTP requests
 */
const sellerService = require('../services/sellerService');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');

class SellerController {
  register = catchAsync(async (req, res) => {
    const seller = await sellerService.registerSeller(req.user._id, req.body);
    ResponseHandler.created(res, seller, 'Seller registration submitted for verification');
  });

  getProfile = catchAsync(async (req, res) => {
    const seller = await sellerService.getSellerProfile(req.params.id || req.user.sellerId);
    ResponseHandler.success(res, seller, 'Seller profile retrieved');
  });

  updateProfile = catchAsync(async (req, res) => {
    const seller = await sellerService.updateSellerProfile(
      req.params.id || req.user.sellerId,
      req.user._id,
      req.body
    );
    ResponseHandler.success(res, seller, 'Seller profile updated');
  });

  getDashboard = catchAsync(async (req, res) => {
    const dashboard = await sellerService.getDashboard(req.user.sellerId);
    ResponseHandler.success(res, dashboard, 'Dashboard data retrieved');
  });

  getAnalytics = catchAsync(async (req, res) => {
    const { period } = req.query;
    const analytics = await sellerService.getAnalytics(req.user.sellerId, period);
    ResponseHandler.success(res, analytics, 'Analytics data retrieved');
  });

  // Admin endpoints
  getAllSellers = catchAsync(async (req, res) => {
    const result = await sellerService.getAllSellers(req.query);
    ResponseHandler.paginated(res, result.data, result.pagination, 'Sellers retrieved');
  });

  verifySeller = catchAsync(async (req, res) => {
    const { status, reason } = req.body;
    const seller = await sellerService.verifySeller(req.params.id, req.user._id, status, reason);
    ResponseHandler.success(res, seller, `Seller ${status}`);
  });

  suspendSeller = catchAsync(async (req, res) => {
    const { reason } = req.body;
    const seller = await sellerService.suspendSeller(req.params.id, req.user._id, reason);
    ResponseHandler.success(res, seller, 'Seller suspended');
  });

  getTopSellers = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const sellers = await sellerService.getTopSellers(parseInt(limit) || 10);
    ResponseHandler.success(res, sellers, 'Top sellers retrieved');
  });

  // BUG FIX: GET /sellers/orders — frontend sellerAPI.getOrders() called this
  // but the endpoint didn't exist. Delegates to Order model filtered by sellerId.
  getSellerOrders = catchAsync(async (req, res) => {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (page - 1) * limit;
    const { ValidationError } = require('../utils/AppError');

    if (!req.user.sellerId) {
      throw new ValidationError('Seller profile not linked to account. Contact support.');
    }

    const Order = require('../models/Order');
    const filter = { 'items.seller': req.user.sellerId };
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name')
        .populate('items.product', 'name images')
        .lean(),
      Order.countDocuments(filter),
    ]);

    ResponseHandler.paginated(res, orders, { page: parseInt(page), limit: parseInt(limit), total }, 'Seller orders retrieved');
  });

  // BUG FIX: GET /sellers/earnings — frontend sellerAPI.getEarnings() called this
  // but no earnings endpoint existed anywhere. Returns earnings summary + breakdown.
  getEarnings = catchAsync(async (req, res) => {
    const { ValidationError } = require('../utils/AppError');
    if (!req.user.sellerId) {
      throw new ValidationError('Seller profile not linked to account. Contact support.');
    }

    const Order = require('../models/Order');
    const sellerId = req.user.sellerId;

    const [totalEarnings, pendingEarnings, monthlyBreakdown] = await Promise.all([
      Order.aggregate([
        { $match: { 'items.seller': sellerId, status: { $in: ['delivered', 'completed'] } } },
        { $unwind: '$items' },
        { $match: { 'items.seller': sellerId } },
        { $group: { _id: null, total: { $sum: '$items.sellerEarnings' } } },
      ]),
      Order.aggregate([
        { $match: { 'items.seller': sellerId, status: { $in: ['confirmed', 'processing', 'shipped'] } } },
        { $unwind: '$items' },
        { $match: { 'items.seller': sellerId } },
        { $group: { _id: null, total: { $sum: '$items.sellerEarnings' } } },
      ]),
      Order.aggregate([
        { $match: { 'items.seller': sellerId, createdAt: { $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) } } },
        { $unwind: '$items' },
        { $match: { 'items.seller': sellerId } },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          earnings: { $sum: '$items.sellerEarnings' },
          orders: { $sum: 1 },
        }},
        { $sort: { _id: 1 } },
      ]),
    ]);

    ResponseHandler.success(res, {
      total: totalEarnings[0]?.total || 0,
      pending: pendingEarnings[0]?.total || 0,
      monthly: monthlyBreakdown,
    }, 'Earnings retrieved');
  });
}

module.exports = new SellerController();