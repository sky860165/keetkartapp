/**
 * Product Service
 */
const path = require('path');
const Product = require('../models/Product');
const { NotFoundError, AuthorizationError } = require('../utils/AppError');
const slugify = require('slugify');

// BUG FIX: f.path (set by multer's diskStorage) is a filesystem path, not a
// public URL. Build the actual URL the static /uploads route serves.
const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
const buildImageUrl = (f) => f?.path
  ? `${BASE_URL}/uploads/products/${path.basename(f.path)}`
  : 'https://via.placeholder.com/400?text=Product';

class ProductService {
  async createProduct(data, files = [], user) {
    // Build images array from uploaded files
    const images = files.map((f, i) => ({
      url: buildImageUrl(f), // replace with cloud URL in production
      alt: data.name,
      isPrimary: i === 0,
    }));

    const product = await Product.create({
      ...data,
      seller: user.sellerId || user._id,
      images,
    });

    return product;
  }

  async getProducts(query = {}) {
    const {
      page = 1,
      limit = 20,
      sort = '-createdAt',
      seller,
      category,
      brand,
      minPrice,
      maxPrice,
      search,
      isActive = true,
    } = query;

    const filter = {};
    // Allow isActive to be undefined (show all) for seller-scoped queries
    if (isActive !== undefined) filter.isActive = isActive;
    if (seller) filter.seller = seller;
    if (category) filter.category = category;
    if (brand) filter.brand = { $regex: brand, $options: 'i' };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }
    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Product.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('seller', 'businessName')
        .lean(),
      Product.countDocuments(filter),
    ]);

    return {
      data,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    };
  }

  async getProductById(id) {
    const product = await Product.findById(id).populate('seller', 'businessName rating').populate('category', 'name slug');
    if (!product) throw new NotFoundError('Product');
    return product;
  }

  async getProductBySlug(slug) {
    const product = await Product.findOne({ slug, isActive: true })
      .populate('seller', 'businessName rating')
      .populate('category', 'name slug');
    if (!product) throw new NotFoundError('Product');
    return product;
  }

  async getFeatured(limit = 12) {
    return Product.find({ isActive: true, isFeatured: true })
      .sort('-ratings.average -salesCount')
      .limit(limit)
      .select('name slug images price comparePrice ratings')
      .lean();
  }

  async getBestSellers(limit = 12) {
    return Product.find({ isActive: true })
      .sort('-salesCount -ratings.average')
      .limit(limit)
      .select('name slug images price comparePrice ratings salesCount')
      .lean();
  }

  async getNewArrivals(limit = 12) {
    return Product.find({ isActive: true })
      .sort('-createdAt')
      .limit(limit)
      .select('name slug images price comparePrice ratings createdAt')
      .lean();
  }

  async updateProduct(id, data, files = [], user) {
    const product = await Product.findById(id);
    if (!product) throw new NotFoundError('Product');

    const isOwner = product.seller.toString() === (user.sellerId || user._id).toString();
    const isAdmin = ['admin', 'superadmin'].includes(user.role);
    if (!isOwner && !isAdmin) throw new AuthorizationError('Not authorized to update this product');

    if (files.length > 0) {
      const newImages = files.map((f, i) => ({
        url: buildImageUrl(f),
        alt: data.name || product.name,
        isPrimary: i === 0,
      }));
      data.images = [...(product.images || []), ...newImages];
    }

    Object.assign(product, data);
    await product.save();
    return product;
  }

  async deleteProduct(id, user) {
    const product = await Product.findById(id);
    if (!product) throw new NotFoundError('Product');

    const isOwner = product.seller.toString() === (user.sellerId || user._id).toString();
    const isAdmin = ['admin', 'superadmin'].includes(user.role);
    if (!isOwner && !isAdmin) throw new AuthorizationError('Not authorized to delete this product');

    product.isActive = false;
    await product.save();
  }
}

module.exports = new ProductService();
