/**
 * Review Controller
 */
const Review = require('../models/Review');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError, ValidationError, AuthorizationError } = require('../utils/AppError');

class ReviewController {
  getProductReviews = catchAsync(async (req, res) => {
    const { productId } = req.params;
    const { page = 1, limit = 10, sort = '-createdAt' } = req.query;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find({ product: productId, isActive: true })
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name avatar'),
      Review.countDocuments({ product: productId, isActive: true }),
    ]);

    ResponseHandler.paginated(res, reviews, { page: parseInt(page), limit: parseInt(limit), total }, 'Product reviews retrieved');
  });

  getSellerReviews = catchAsync(async (req, res) => {
    const { sellerId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find({ seller: sellerId, isActive: true })
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name avatar'),
      Review.countDocuments({ seller: sellerId, isActive: true }),
    ]);

    ResponseHandler.paginated(res, reviews, { page: parseInt(page), limit: parseInt(limit), total }, 'Seller reviews retrieved');
  });

  createProductReview = catchAsync(async (req, res) => {
    const { productId } = req.params;
    const { rating, title, comment, order } = req.body;

    if (!order) throw new ValidationError('orderId is required to submit a review');

    const existing = await Review.findOne({ product: productId, user: req.user._id });
    if (existing) throw new ValidationError('You have already reviewed this product');

    const review = await Review.create({
      product: productId,
      user: req.user._id,
      order,
      rating,
      title,
      comment,
      isActive: true, // Auto-approve; set to false if moderation needed
    });

    await review.populate('user', 'name avatar');
    ResponseHandler.created(res, review, 'Review submitted');
  });

  createSellerReview = catchAsync(async (req, res) => {
    const { sellerId } = req.params;
    const { rating, title, comment, order } = req.body;

    if (!order) throw new ValidationError('orderId is required');

    const existing = await Review.findOne({ seller: sellerId, user: req.user._id });
    if (existing) throw new ValidationError('You have already reviewed this seller');

    const review = await Review.create({
      seller: sellerId,
      user: req.user._id,
      order,
      rating,
      title,
      comment,
      isActive: true,
    });

    ResponseHandler.created(res, review, 'Seller review submitted');
  });

  markHelpful = catchAsync(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new NotFoundError('Review');

    // SECURITY FIX: Prevent duplicate votes — track users who marked helpful
    review.helpful = review.helpful || { count: 0, users: [] };
    const userId = req.user._id.toString();
    if (review.helpful.users.map(id => id.toString()).includes(userId)) {
      throw new ValidationError('You have already marked this review as helpful');
    }

    review.helpful.users.push(req.user._id);
    review.helpful.count = review.helpful.users.length;
    await review.save();
    ResponseHandler.success(res, { helpfulCount: review.helpful.count }, 'Marked as helpful');
  });

  updateReview = catchAsync(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new NotFoundError('Review');
    if (review.user.toString() !== req.user._id.toString()) throw new AuthorizationError('Not authorized');

    const { rating, title, comment } = req.body;
    if (rating) review.rating = rating;
    if (title) review.title = title;
    if (comment) review.comment = comment;
    await review.save();

    ResponseHandler.success(res, review, 'Review updated');
  });

  deleteReview = catchAsync(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new NotFoundError('Review');

    const isOwner = review.user.toString() === req.user._id.toString();
    const isAdmin = ['admin', 'superadmin'].includes(req.user.role);
    if (!isOwner && !isAdmin) throw new AuthorizationError('Not authorized');

    await review.deleteOne();
    ResponseHandler.noContent(res, 'Review deleted');
  });

  reportReview = catchAsync(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new NotFoundError('Review');
    review.reports = review.reports || [];
    review.reports.push({ reportedBy: req.user._id, reason: req.body.reason, reportedAt: new Date() });
    await review.save();
    ResponseHandler.success(res, { reportCount: review.reports.length }, 'Review reported');
  });

  // Admin actions
  addAdminResponse = catchAsync(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new NotFoundError('Review');
    review.adminResponse = { comment: req.body.comment, respondedAt: new Date(), respondedBy: req.user._id };
    await review.save();
    ResponseHandler.success(res, review, 'Admin response added');
  });

  approveReview = catchAsync(async (req, res) => {
    const review = await Review.findByIdAndUpdate(req.params.id, { isActive: true }, { new: true });
    if (!review) throw new NotFoundError('Review');
    ResponseHandler.success(res, review, 'Review approved');
  });

  featureReview = catchAsync(async (req, res) => {
    const review = await Review.findByIdAndUpdate(req.params.id, { isFeatured: true }, { new: true });
    if (!review) throw new NotFoundError('Review');
    ResponseHandler.success(res, review, 'Review featured');
  });
}

module.exports = new ReviewController();
