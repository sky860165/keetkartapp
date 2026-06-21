/**
 * AI Search Controller
 * Handles AI-powered search endpoints
 */
const aiSearchService = require('../services/aiSearchService');
const Product = require('../models/Product');
const Category = require('../models/Category');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');

class SearchController {
  /**
   * @desc    AI Smart Search
   * @route   GET /api/v2/search
   * @access  Public
   */
  search = catchAsync(async (req, res) => {
    const { q, page, limit, category, brand, minPrice, maxPrice, rating, sort, inStock } = req.query;

    const filters = {};
    if (category) filters.category = category;
    if (brand) filters.brand = brand;
    if (minPrice) filters.minPrice = minPrice;
    if (maxPrice) filters.maxPrice = maxPrice;
    if (rating) filters.rating = rating;
    if (inStock) filters.inStock = inStock;

    const result = await aiSearchService.smartSearch(q || '', {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      filters,
      sortBy: sort || 'relevance',
      userId: req.user?._id,
    });

    ResponseHandler.success(res, result, 'Search results powered by AI');
  });

  /**
   * @desc    Auto-complete suggestions
   * @route   GET /api/v2/search/suggestions
   * @access  Public
   */
  getSuggestions = catchAsync(async (req, res) => {
    const { q, limit } = req.query;

    if (!q || q.length < 2) {
      return ResponseHandler.success(res, [], 'Start typing for suggestions');
    }

    const suggestions = await aiSearchService.getAutoComplete(q, parseInt(limit) || 10);
    ResponseHandler.success(res, suggestions, 'AI suggestions');
  });

  /**
   * @desc    Trending searches
   * @route   GET /api/v2/search/trending
   * @access  Public
   */
  getTrendingSearches = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const trending = await aiSearchService.getTrendingSearches(parseInt(limit) || 10);
    ResponseHandler.success(res, trending, 'Trending searches');
  });

  /**
   * @desc    Trending products
   * @route   GET /api/v2/search/trending-products
   * @access  Public
   */
  getTrendingProducts = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const products = await aiSearchService.getTrendingProducts(parseInt(limit) || 12);
    ResponseHandler.success(res, products, 'Trending products');
  });

  /**
   * @desc    Trending categories
   * @route   GET /api/v2/search/trending-categories
   * @access  Public
   */
  getTrendingCategories = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const categories = await aiSearchService.getTrendingCategories(parseInt(limit) || 8);
    ResponseHandler.success(res, categories, 'Trending categories');
  });

  /**
   * @desc    Get filter options for search
   * @route   GET /api/v2/search/filters
   * @access  Public
   */
  getFilterOptions = catchAsync(async (req, res) => {
    const { q } = req.query;

    const [brands, categories, priceRange, ratings] = await Promise.all([
      // Get available brands
      Product.distinct('brand', { isActive: true }),

      // Get available categories
      Category.find({ isActive: true }).select('name slug').lean(),

      // Get price range
      Product.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } },
      ]),

      // Get rating distribution
      Product.aggregate([
        { $match: { isActive: true, 'ratings.count': { $gt: 0 } } },
        {
          $bucket: {
            groupBy: '$ratings.average',
            boundaries: [0, 1, 2, 3, 4, 5],
            default: 'Other',
            output: { count: { $sum: 1 } },
          },
        },
      ]),
    ]);

    ResponseHandler.success(res, {
      brands: brands.slice(0, 50),
      categories,
      priceRange: priceRange[0] || { min: 0, max: 100000 },
      ratings,
    }, 'Filter options');
  });

  /**
   * @desc    Personalized recommendations
   * @route   GET /api/v2/search/recommendations
   * @access  Private (optional)
   */
  getRecommendations = catchAsync(async (req, res) => {
    const { type, limit } = req.query;
    const userId = req.user?._id;

    const recommendations = await aiSearchService.getRecommendations(
      userId,
      type || 'home',
      parseInt(limit) || 12
    );

    ResponseHandler.success(res, recommendations, 'AI-powered recommendations');
  });

  /**
   * @desc    Similar products
   * @route   GET /api/v2/search/similar/:productId
   * @access  Public
   */
  getSimilarProducts = catchAsync(async (req, res) => {
    const { productId } = req.params;
    const { limit } = req.query;

    const products = await aiSearchService.getSimilarProducts(
      productId,
      parseInt(limit) || 8
    );

    ResponseHandler.success(res, products, 'Similar products');
  });

  /**
   * @desc    Frequently bought together
   * @route   GET /api/v2/search/frequently-bought/:productId
   * @access  Public
   */
  getFrequentlyBought = catchAsync(async (req, res) => {
    const { productId } = req.params;
    const { limit } = req.query;

    const products = await aiSearchService.getFrequentlyBoughtTogether(
      productId,
      parseInt(limit) || 4
    );

    ResponseHandler.success(res, products, 'Frequently bought together');
  });
}

module.exports = new SearchController();