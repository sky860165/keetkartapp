/**
 * Home/Dashboard Controller
 * AI-powered home page data
 */
const aiSearchService = require('../services/aiSearchService');
const Category = require('../models/Category');
const Seller = require('../models/Seller');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');

class HomeController {
  /**
   * @desc    AI Home Page Data
   * @route   GET /api/v2/home
   * @access  Public
   */
  getHomeData = catchAsync(async (req, res) => {
    const userId = req.user?._id;

    const [
      categories,
      featuredCategories,
      trendingProducts,
      bestSellers,
      newArrivals,
      topSellers,
      recommendations,
      trendingSearches,
    ] = await Promise.all([
      Category.getTree(null, 2),
      Category.getFeatured(8),
      aiSearchService.getTrendingProducts(12),
      aiSearchService.getRecommendations(null, 'home', 12), // trending fallback
      require('../models/Product').getNewArrivals(12),
      Seller.getTopSellers(6),
      userId ? aiSearchService.getRecommendations(userId, 'home', 12) : [],
      aiSearchService.getTrendingSearches(10),
    ]);

    const homeData = {
      hero: {
        banners: [
          { id: 1, image: '/banners/hero1.jpg', title: 'Summer Sale', subtitle: 'Up to 70% Off', link: '/sale' },
          { id: 2, image: '/banners/hero2.jpg', title: 'New Arrivals', subtitle: 'Latest Collection', link: '/new' },
        ],
      },
      categories: {
        all: categories,
        featured: featuredCategories,
      },
      products: {
        trending: trendingProducts,
        bestSellers: bestSellers.slice(0, 12),
        newArrivals,
        personalized: recommendations,
      },
      sellers: {
        top: topSellers,
      },
      search: {
        trending: trendingSearches,
      },
      deals: {
        flashSale: {
          title: 'Flash Sale',
          endsAt: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hours
          products: trendingProducts.slice(0, 6),
        },
      },
    };

    ResponseHandler.success(res, homeData, 'AI-powered home data');
  });

  /**
   * @desc    AI Personalized Feed
   * @route   GET /api/v2/home/feed
   * @access  Private
   */
  getPersonalizedFeed = catchAsync(async (req, res) => {
    const userId = req.user._id;

    const [recommendations, recentlyViewed, deals] = await Promise.all([
      aiSearchService.getRecommendations(userId, 'home', 20),
      this.getRecentlyViewed(userId, 10),
      this.getPersonalizedDeals(userId),
    ]);

    ResponseHandler.success(res, {
      recommendations,
      recentlyViewed,
      deals,
    }, 'Your personalized feed');
  });

  async getRecentlyViewed(userId, limit) {
    // Get from Redis or analytics
    return [];
  }

  async getPersonalizedDeals(userId) {
    // AI-generated deals based on user preferences
    return [];
  }

  // BUG FIX: Frontend homeAPI.getBanners/getFeatured/getDeals called granular
  // endpoints that didn't exist. Added handlers that return the relevant slice
  // from the same data the full /home endpoint already computes.
  getBanners = catchAsync(async (req, res) => {
    const banners = [
      { id: 1, image: '/banners/hero1.jpg', title: 'Summer Sale', subtitle: 'Up to 70% Off', link: '/sale' },
      { id: 2, image: '/banners/hero2.jpg', title: 'New Arrivals', subtitle: 'Latest Collection', link: '/new' },
      { id: 3, image: '/banners/hero3.jpg', title: 'Electronics Week', subtitle: 'Top Brands, Best Prices', link: '/search?q=electronics' },
    ];
    ResponseHandler.success(res, banners, 'Banners retrieved');
  });

  getFeaturedProducts = catchAsync(async (req, res) => {
    const products = await aiSearchService.getTrendingProducts(12);
    ResponseHandler.success(res, products, 'Featured products retrieved');
  });

  getDeals = catchAsync(async (req, res) => {
    const products = await aiSearchService.getTrendingProducts(6);
    const deals = {
      flashSale: {
        title: 'Flash Sale',
        endsAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
        products,
      },
    };
    ResponseHandler.success(res, deals, 'Deals retrieved');
  });
}

module.exports = new HomeController();