/**
 * AI Search Routes
 * Smart search, auto-complete, trending, recommendations
 */
const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { optionalAuth } = require('../middleware/auth');

// AI Smart Search
router.get('/', optionalAuth, searchController.search);

// Auto-complete suggestions
router.get('/suggestions', searchController.getSuggestions);
// BUG FIX: Frontend searchAPI.autocomplete() calls /search/autocomplete but
// backend only had /search/suggestions. Added alias so both paths work.
router.get('/autocomplete', searchController.getSuggestions);

// Trending
router.get('/trending', searchController.getTrendingSearches);
router.get('/trending-products', searchController.getTrendingProducts);
router.get('/trending-categories', searchController.getTrendingCategories);

// Filter options
router.get('/filters', searchController.getFilterOptions);

// Recommendations (personalized)
router.get('/recommendations', optionalAuth, searchController.getRecommendations);

// Similar products
router.get('/similar/:productId', searchController.getSimilarProducts);

// Frequently bought together
router.get('/frequently-bought/:productId', searchController.getFrequentlyBought);

module.exports = router;