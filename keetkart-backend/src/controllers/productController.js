/**
 * Product Controller - AI Enhanced
 */
const productService = require('../services/productService');
const aiSearchService = require('../services/aiSearchService');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');

class ProductController {
  createProduct = catchAsync(async (req, res) => {
    const product = await productService.createProduct(req.body, req.files || [], req.user);
    ResponseHandler.created(res, product, 'Product created successfully');
  });

  getProducts = catchAsync(async (req, res) => {
    const result = await productService.getProducts(req.query);
    ResponseHandler.paginated(res, result.data, result.pagination, 'Products retrieved');
  });

  getProductById = catchAsync(async (req, res) => {
    const product = await productService.getProductById(req.params.id);

    // Get AI recommendations
    const [similar, frequentlyBought] = await Promise.all([
      aiSearchService.getSimilarProducts(req.params.id, 8),
      aiSearchService.getFrequentlyBoughtTogether(req.params.id, 4),
    ]);

    ResponseHandler.success(res, {
      ...product.toObject(),
      aiRecommendations: { similar, frequentlyBought },
    }, 'Product retrieved with AI recommendations');
  });

  getProductBySlug = catchAsync(async (req, res) => {
    const product = await productService.getProductBySlug(req.params.slug);

    const [similar, frequentlyBought] = await Promise.all([
      aiSearchService.getSimilarProducts(product._id, 8),
      aiSearchService.getFrequentlyBoughtTogether(product._id, 4),
    ]);

    ResponseHandler.success(res, {
      ...product.toObject(),
      aiRecommendations: { similar, frequentlyBought },
    }, 'Product retrieved with AI recommendations');
  });

  getFeaturedProducts = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const products = await productService.getFeatured(parseInt(limit) || 12);
    ResponseHandler.success(res, products, 'Featured products retrieved');
  });

  getBestSellers = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const products = await productService.getBestSellers(parseInt(limit) || 12);
    ResponseHandler.success(res, products, 'Best sellers retrieved');
  });

  getNewArrivals = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const products = await productService.getNewArrivals(parseInt(limit) || 12);
    ResponseHandler.success(res, products, 'New arrivals retrieved');
  });

  getTrendingProducts = catchAsync(async (req, res) => {
    const { limit } = req.query;
    const products = await aiSearchService.getTrendingProducts(parseInt(limit) || 12);
    ResponseHandler.success(res, products, 'Trending products retrieved');
  });

  updateProduct = catchAsync(async (req, res) => {
    const product = await productService.updateProduct(req.params.id, req.body, req.files || [], req.user);
    ResponseHandler.success(res, product, 'Product updated');
  });

  deleteProduct = catchAsync(async (req, res) => {
    await productService.deleteProduct(req.params.id, req.user);
    ResponseHandler.noContent(res, 'Product deleted');
  });

  // BUG FIX: GET /sellers/products — frontend sellerAPI.getProducts() called this
  // but the route and handler didn't exist. Returns products scoped to the
  // authenticated seller using their sellerId.
  getSellerProducts = catchAsync(async (req, res) => {
    const { ValidationError } = require('../utils/AppError');
    if (!req.user.sellerId) {
      throw new ValidationError('Seller profile not linked to account. Contact support.');
    }
    const result = await productService.getProducts({
      ...req.query,
      seller: req.user.sellerId,
      isActive: undefined, // sellers see all their products incl. inactive
    });
    ResponseHandler.paginated(res, result.data, result.pagination, 'Seller products retrieved');
  });
}

module.exports = new ProductController();