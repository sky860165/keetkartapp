/**
 * AI Search Service
 * Smart search with NLP, auto-complete, trending, and recommendations
 */
const Product = require('../models/Product');
const Category = require('../models/Category');
const Seller = require('../models/Seller');
const Order = require('../models/Order');
const redis = require('../config/redis');
const logger = require('../utils/logger');

class AISearchService {
  constructor() {
    this.trendingWindow = 24 * 60 * 60; // 24 hours
    this.searchHistoryLimit = 1000;
  }

  /**
   * AI-Powered Smart Search
   * Handles typos, synonyms, NLP queries
   */
  async smartSearch(query, options = {}) {
    const { 
      page = 1, 
      limit = 20, 
      filters = {}, 
      sortBy = 'relevance',
      userId = null 
    } = options;

    const startTime = Date.now();

    // 1. Clean and normalize query
    const cleanQuery = this.normalizeQuery(query);

    // 2. Check cache
    const cacheKey = `search:${cleanQuery}:${JSON.stringify(filters)}:${page}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      logger.info(`AI Search cache hit: "${query}"`);
      return cached;
    }

    // 3. Extract intent and entities
    const intent = this.extractIntent(cleanQuery);
    const entities = this.extractEntities(cleanQuery);

    // 4. Build AI-enhanced search pipeline
    const searchPipeline = this.buildSearchPipeline(cleanQuery, intent, entities, filters);

    // 5. Execute search
    const [products, total] = await Promise.all([
      Product.aggregate(searchPipeline)
        .skip((page - 1) * limit)
        .limit(limit),
      this.getTotalCount(cleanQuery, intent, entities, filters)
    ]);

    // 6. AI Ranking - Re-rank results
    const rankedProducts = await this.aiRankProducts(products, cleanQuery, userId);

    // 7. Get related searches
    const relatedSearches = await this.getRelatedSearches(cleanQuery);

    // 8. Get AI suggestions
    const aiSuggestions = await this.getAISuggestions(cleanQuery, rankedProducts);

    // 9. Log search for trending
    await this.logSearch(query, userId, rankedProducts.length);

    const result = {
      query: cleanQuery,
      originalQuery: query,
      intent,
      entities,
      products: rankedProducts,
      relatedSearches,
      aiSuggestions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
      searchTime: `${Date.now() - startTime}ms`,
      aiPowered: true,
    };

    // Cache for 5 minutes
    await redis.set(cacheKey, result, 300);

    return result;
  }

  /**
   * Normalize query - handle typos, plurals, etc.
   */
  /**
   * Escape special regex characters in raw user input before building a RegExp
   */
  escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  normalizeQuery(query) {
    return query
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s\-]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\b(mobiles?)\b/g, 'mobile phone')
      .replace(/\b(laptops?)\b/g, 'laptop computer')
      .replace(/\b(earbuds?|airpods?)\b/g, 'wireless earphones')
      .replace(/\b(watches?)\b/g, 'smart watch')
      .replace(/\b(shoes?)\b/g, 'footwear')
      .replace(/\b(tshirts?)\b/g, 't-shirt')
      .replace(/\b(jeans?)\b/g, 'denim pants')
      .replace(/\b(fridges?)\b/g, 'refrigerator')
      .replace(/\b(tvs?)\b/g, 'television')
      .replace(/\b(ac|acs)\b/g, 'air conditioner');
  }

  /**
   * Extract search intent
   */
  extractIntent(query) {
    const intents = {
      buy: /\b(buy|purchase|order|get|shop|best price|deal|offer)\b/,
      compare: /\b(compare|vs|versus|difference|better|which)\b/,
      info: /\b(review|rating|specification|features|details|about)\b/,
      price: /\b(price|cost|cheap|expensive|budget|under|below|above)\b/,
      brand: /\b(brand|company|make|manufacturer)\b/,
      new: /\b(new|latest|recent|2024|2025|2026)\b/,
      discount: /\b(discount|sale|off|percent|%)\b/,
    };

    for (const [intent, pattern] of Object.entries(intents)) {
      if (pattern.test(query)) return intent;
    }
    return 'browse';
  }

  /**
   * Extract entities from query
   */
  extractEntities(query) {
    const entities = {
      brands: [],
      categories: [],
      priceRange: null,
      colors: [],
      sizes: [],
      ratings: null,
    };

    // Brand extraction
    const brandPatterns = [
      'apple', 'samsung', 'sony', 'lg', 'oneplus', 'xiaomi', 'realme', 
      'nike', 'adidas', 'puma', 'gucci', 'zara', 'h&m',
      'hp', 'dell', 'lenovo', 'asus', 'acer',
    ];
    brandPatterns.forEach(brand => {
      if (query.includes(brand)) entities.brands.push(brand);
    });

    // Price extraction
    const priceMatch = query.match(/(under|below|less than|cheaper than)\s*(\d+)/);
    if (priceMatch) {
      entities.priceRange = { max: parseInt(priceMatch[2]) };
    }
    const priceRangeMatch = query.match(/(between|\d+)\s*(to|and|\-)\s*(\d+)/);
    if (priceRangeMatch) {
      entities.priceRange = {
        min: parseInt(priceRangeMatch[1]),
        max: parseInt(priceRangeMatch[3])
      };
    }

    // Color extraction
    const colors = ['red', 'blue', 'green', 'black', 'white', 'yellow', 'pink', 'purple', 'orange', 'gray', 'silver', 'gold'];
    colors.forEach(color => {
      if (query.includes(color)) entities.colors.push(color);
    });

    // Rating extraction
    const ratingMatch = query.match(/(\d+)\s*star|above\s*(\d+)/);
    if (ratingMatch) {
      entities.ratings = parseInt(ratingMatch[1] || ratingMatch[2]);
    }

    return entities;
  }

  /**
   * Build MongoDB aggregation pipeline
   */
  buildSearchPipeline(query, intent, entities, filters) {
    const pipeline = [];

    // Match stage
    const matchStage = { isActive: true };

    // Text search with boosting
    if (query.length > 0) {
      matchStage.$or = [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { brand: { $regex: query, $options: 'i' } },
        { tags: { $in: [new RegExp(query, 'i')] } },
        { 'specifications.value': { $regex: query, $options: 'i' } },
      ];
    }

    // Apply entity filters
    if (entities.brands.length > 0) {
      matchStage.brand = { $in: entities.brands };
    }
    if (entities.priceRange) {
      matchStage.price = {};
      if (entities.priceRange.min) matchStage.price.$gte = entities.priceRange.min;
      if (entities.priceRange.max) matchStage.price.$lte = entities.priceRange.max;
    }
    if (entities.ratings) {
      matchStage['ratings.average'] = { $gte: entities.ratings };
    }

    // Apply user filters
    if (filters.category) matchStage.category = filters.category;
    if (filters.seller) matchStage.seller = filters.seller;
    if (filters.minPrice) {
      matchStage.price = matchStage.price || {};
      matchStage.price.$gte = parseFloat(filters.minPrice);
    }
    if (filters.maxPrice) {
      matchStage.price = matchStage.price || {};
      matchStage.price.$lte = parseFloat(filters.maxPrice);
    }
    if (filters.brand) matchStage.brand = filters.brand;
    if (filters.rating) matchStage['ratings.average'] = { $gte: parseFloat(filters.rating) };
    if (filters.inStock === 'true') matchStage.quantity = { $gt: 0 };
    if (filters.isFeatured === 'true') matchStage.isFeatured = true;

    pipeline.push({ $match: matchStage });

    // Add relevance score
    pipeline.push({
      $addFields: {
        relevanceScore: {
          $add: [
            { $cond: [{ $regexMatch: { input: '$name', regex: new RegExp(query, 'i') } }, 10, 0] },
            { $cond: [{ $regexMatch: { input: '$brand', regex: new RegExp(query, 'i') } }, 8, 0] },
            { $multiply: ['$ratings.average', 2] },
            { $multiply: ['$salesCount', 0.01] },
            { $cond: [{ $eq: ['$isFeatured', true] }, 5, 0] },
            { $cond: [{ $eq: ['$isBestSeller', true] }, 3, 0] },
          ],
        },
      },
    });

    // Sort based on intent
    let sortStage = {};
    switch (intent) {
      case 'price':
        sortStage = { price: 1, relevanceScore: -1 };
        break;
      case 'buy':
        sortStage = { salesCount: -1, relevanceScore: -1 };
        break;
      case 'compare':
        sortStage = { 'ratings.average': -1, relevanceScore: -1 };
        break;
      default:
        sortStage = { relevanceScore: -1, salesCount: -1 };
    }
    pipeline.push({ $sort: sortStage });

    // Lookup seller info
    pipeline.push({
      $lookup: {
        from: 'sellers',
        localField: 'seller',
        foreignField: '_id',
        as: 'sellerInfo',
      },
    });
    pipeline.push({ $unwind: { path: '$sellerInfo', preserveNullAndEmptyArrays: true } });

    // Lookup category info
    pipeline.push({
      $lookup: {
        from: 'categories',
        localField: 'category',
        foreignField: '_id',
        as: 'categoryInfo',
      },
    });
    pipeline.push({ $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } });

    // Project final fields
    pipeline.push({
      $project: {
        name: 1,
        slug: 1,
        brand: 1,
        price: 1,
        comparePrice: 1,
        images: 1,
        ratings: 1,
        salesCount: 1,
        discountPercentage: 1,
        inStock: 1,
        isFeatured: 1,
        isBestSeller: 1,
        relevanceScore: 1,
        seller: {
          _id: '$sellerInfo._id',
          businessName: '$sellerInfo.businessName',
          logo: '$sellerInfo.logo',
          ratings: '$sellerInfo.ratings',
        },
        category: {
          _id: '$categoryInfo._id',
          name: '$categoryInfo.name',
          slug: '$categoryInfo.slug',
        },
      },
    });

    return pipeline;
  }

  /**
   * AI Rank Products - Personalized ranking
   */
  async aiRankProducts(products, query, userId) {
    if (!userId) return products;

    // Get user preferences from order history
    const userPreferences = await this.getUserPreferences(userId);

    return products.map(product => {
      let score = product.relevanceScore || 0;

      // Boost based on user preferences
      if (userPreferences.brands.includes(product.brand?.toLowerCase())) score += 3;
      if (userPreferences.categories.includes(product.category?._id?.toString())) score += 2;
      if (product.price <= userPreferences.avgOrderValue) score += 1;

      // Boost based on seller rating
      if (product.seller?.ratings?.average >= 4.5) score += 2;

      return { ...product, aiRankScore: score };
    }).sort((a, b) => b.aiRankScore - a.aiRankScore);
  }

  /**
   * Get user preferences from order history
   */
  async getUserPreferences(userId) {
    const cacheKey = `user:prefs:${userId}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const orders = await Order.find({ user: userId })
      .populate('items.product', 'brand category price')
      .lean();

    const brands = [];
    const categories = [];
    let totalValue = 0;
    let count = 0;

    orders.forEach(order => {
      order.items.forEach(item => {
        if (item.product?.brand) brands.push(item.product.brand.toLowerCase());
        if (item.product?.category) categories.push(item.product.category.toString());
        totalValue += item.price * item.quantity;
        count += item.quantity;
      });
    });

    const preferences = {
      brands: [...new Set(brands)],
      categories: [...new Set(categories)],
      avgOrderValue: count > 0 ? totalValue / count : 1000,
    };

    await redis.set(cacheKey, preferences, 3600);
    return preferences;
  }

  /**
   * Get Related Searches
   */
  async getRelatedSearches(query) {
    const cacheKey = `related:${query}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    // Get trending searches containing similar terms
    const related = await redis.client?.zrevrange('trending:searches', 0, 20) || [];

    const filtered = related
      .filter(s => s !== query && s.includes(query.split(' ')[0]))
      .slice(0, 8);

    // Generate AI suggestions
    const suggestions = [
      `${query} under 1000`,
      `${query} best seller`,
      `${query} with discount`,
      `best ${query} 2026`,
      `${query} top rated`,
      ...filtered,
    ].slice(0, 8);

    await redis.set(cacheKey, suggestions, 1800);
    return suggestions;
  }

  /**
   * Get AI Suggestions
   */
  async getAISuggestions(query, products) {
    const suggestions = [];

    // Price-based suggestions
    const prices = products.map(p => p.price).filter(p => p > 0);
    if (prices.length > 0) {
      const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
      suggestions.push({
        type: 'price_filter',
        label: `Under ₹${Math.round(avgPrice * 0.7)}`,
        filter: { maxPrice: Math.round(avgPrice * 0.7) },
      });
      suggestions.push({
        type: 'price_filter',
        label: `Under ₹${Math.round(avgPrice)}`,
        filter: { maxPrice: Math.round(avgPrice) },
      });
    }

    // Brand suggestions
    const brands = [...new Set(products.map(p => p.brand).filter(Boolean))];
    if (brands.length > 1) {
      suggestions.push({
        type: 'brand_filter',
        label: `Top brands: ${brands.slice(0, 3).join(', ')}`,
        brands: brands.slice(0, 3),
      });
    }

    // Rating suggestion
    suggestions.push({
      type: 'rating_filter',
      label: '4+ Star Rated',
      filter: { rating: 4 },
    });

    // Sort suggestions
    suggestions.push({
      type: 'sort',
      label: 'Best Selling',
      sort: 'sales',
    });
    suggestions.push({
      type: 'sort',
      label: 'Newest First',
      sort: 'newest',
    });

    return suggestions;
  }

  /**
   * Get Auto-Complete Suggestions
   */
  async getAutoComplete(query, limit = 10) {
    if (!query || query.length < 2) return [];

    const cacheKey = `autocomplete:${query}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    // BUG FIX: query here is raw user input (unlike smartSearch's
    // normalizeQuery'd query), so special regex characters like ( ) [ ] *
    // must be escaped or a query such as "iPhone (" throws a SyntaxError
    // and crashes the autocomplete endpoint.
    const regex = new RegExp(`^${this.escapeRegex(query)}`, 'i');

    const [products, categories, brands, trending] = await Promise.all([
      // Product names
      Product.find({ name: regex, isActive: true })
        .select('name slug')
        .limit(limit)
        .lean(),

      // Categories
      Category.find({ name: regex, isActive: true })
        .select('name slug')
        .limit(5)
        .lean(),

      // Brands (distinct)
      Product.distinct('brand', { brand: regex, isActive: true }),

      // Trending searches
      redis.client?.zrevrange('trending:searches', 0, limit) || [],
    ]);

    const suggestions = [
      ...products.map(p => ({ type: 'product', text: p.name, slug: p.slug })),
      ...categories.map(c => ({ type: 'category', text: c.name, slug: c.slug })),
      ...brands.slice(0, 5).map(b => ({ type: 'brand', text: b })),
      ...trending.filter(t => t.toLowerCase().startsWith(query.toLowerCase())).slice(0, 5)
        .map(t => ({ type: 'trending', text: t })),
    ].slice(0, limit);

    await redis.set(cacheKey, suggestions, 300);
    return suggestions;
  }

  /**
   * Get Trending Searches
   */
  async getTrendingSearches(limit = 10) {
    const cacheKey = `trending:searches:top`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const searches = await redis.client?.zrevrange('trending:searches', 0, limit - 1, 'WITHSCORES') || [];

    const formatted = [];
    for (let i = 0; i < searches.length; i += 2) {
      formatted.push({
        query: searches[i],
        count: parseInt(searches[i + 1]),
        trend: 'up', // Could calculate actual trend
      });
    }

    await redis.set(cacheKey, formatted, 300);
    return formatted;
  }

  /**
   * Get Trending Products
   */
  async getTrendingProducts(limit = 12) {
    const cacheKey = `trending:products:${limit}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const trending = await Order.aggregate([
      { $match: { createdAt: { $gte: twentyFourHoursAgo }, status: { $nin: ['cancelled', 'returned'] } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          orderCount: { $sum: 1 },
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.total' },
        },
      },
      { $sort: { orderCount: -1, quantitySold: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      { $match: { 'product.isActive': true } },
      {
        $project: {
          _id: '$product._id',
          name: '$product.name',
          slug: '$product.slug',
          brand: '$product.brand',
          price: '$product.price',
          comparePrice: '$product.comparePrice',
          images: '$product.images',
          ratings: '$product.ratings',
          orderCount: 1,
          quantitySold: 1,
          revenue: 1,
          trending: true,
        },
      },
    ]);

    await redis.set(cacheKey, trending, 600); // 10 min cache
    return trending;
  }

  /**
   * Get Trending Categories
   */
  async getTrendingCategories(limit = 8) {
    const cacheKey = `trending:categories:${limit}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const trending = await Order.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $group: {
          _id: '$product.category',
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { orderCount: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $project: {
          _id: '$category._id',
          name: '$category.name',
          slug: '$category.slug',
          image: '$category.image',
          orderCount: 1,
        },
      },
    ]);

    await redis.set(cacheKey, trending, 1800);
    return trending;
  }

  /**
   * Get Personalized Recommendations
   */
  async getRecommendations(userId, type = 'home', limit = 12) {
    const cacheKey = `recommendations:${userId}:${type}:${limit}`;
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    let recommendations = [];

    if (type === 'home') {
      // Mix of trending, personalized, and new arrivals
      const [trending, personalized, newArrivals] = await Promise.all([
        this.getTrendingProducts(Math.floor(limit * 0.4)),
        this.getPersonalizedProducts(userId, Math.floor(limit * 0.4)),
        Product.getNewArrivals(Math.floor(limit * 0.2)),
      ]);
      recommendations = [...trending, ...personalized, ...newArrivals];
    } else if (type === 'similar') {
      recommendations = await this.getSimilarProducts(userId, limit);
    } else if (type === 'frequently_bought') {
      recommendations = await this.getFrequentlyBoughtTogether(userId, limit);
    }

    // Remove duplicates
    const seen = new Set();
    recommendations = recommendations.filter(item => {
      const id = item._id?.toString();
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }).slice(0, limit);

    await redis.set(cacheKey, recommendations, 1800);
    return recommendations;
  }

  /**
   * Get Personalized Products based on user history
   */
  async getPersonalizedProducts(userId, limit) {
    const prefs = await this.getUserPreferences(userId);

    const query = { isActive: true };
    if (prefs.brands.length > 0) query.brand = { $in: prefs.brands };
    if (prefs.categories.length > 0) query.category = { $in: prefs.categories };

    return Product.find(query)
      .sort({ salesCount: -1, 'ratings.average': -1 })
      .limit(limit)
      .select('name slug brand price comparePrice images ratings salesCount')
      .lean();
  }

  /**
   * Get Similar Products
   */
  async getSimilarProducts(productId, limit = 8) {
    const product = await Product.findById(productId).select('category brand tags');
    if (!product) return [];

    return Product.find({
      _id: { $ne: productId },
      $or: [
        { category: product.category },
        { brand: product.brand },
        { tags: { $in: product.tags } },
      ],
      isActive: true,
    })
      .sort({ salesCount: -1 })
      .limit(limit)
      .select('name slug brand price comparePrice images ratings')
      .lean();
  }

  /**
   * Get Frequently Bought Together
   */
  async getFrequentlyBoughtTogether(productId, limit = 4) {
    const orders = await Order.find({
      'items.product': productId,
      status: { $nin: ['cancelled', 'returned'] },
    }).select('items.product');

    const productCounts = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        const id = item.product.toString();
        if (id !== productId.toString()) {
          productCounts[id] = (productCounts[id] || 0) + 1;
        }
      });
    });

    const topProductIds = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);

    return Product.find({ _id: { $in: topProductIds }, isActive: true })
      .select('name slug brand price comparePrice images ratings')
      .lean();
  }

  /**
   * Log search for trending
   */
  async logSearch(query, userId, resultCount) {
    try {
      // Increment trending score
      await redis.client?.zincrby('trending:searches', 1, query.toLowerCase());

      // Set expiry on trending key
      await redis.client?.expire('trending:searches', this.trendingWindow);

      // Log to search history
      if (userId) {
        await redis.client?.lpush(`search:history:${userId}`, JSON.stringify({
          query,
          timestamp: new Date().toISOString(),
          results: resultCount,
        }));
        await redis.client?.ltrim(`search:history:${userId}`, 0, this.searchHistoryLimit - 1);
      }
    } catch (error) {
      logger.error('Search logging error:', error);
    }
  }

  /**
   * Get total count for pagination
   */
  async getTotalCount(query, intent, entities, filters) {
    const matchStage = { isActive: true };
    if (query.length > 0) {
      matchStage.$or = [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { brand: { $regex: query, $options: 'i' } },
      ];
    }
    if (entities.brands.length > 0) matchStage.brand = { $in: entities.brands };
    if (filters.category) matchStage.category = filters.category;
    if (filters.minPrice || filters.maxPrice) {
      matchStage.price = {};
      if (filters.minPrice) matchStage.price.$gte = parseFloat(filters.minPrice);
      if (filters.maxPrice) matchStage.price.$lte = parseFloat(filters.maxPrice);
    }

    return Product.countDocuments(matchStage);
  }
}

module.exports = new AISearchService();