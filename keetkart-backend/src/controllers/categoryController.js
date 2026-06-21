/**
 * Category Controller
 */
const Category = require('../models/Category');
const catchAsync = require('../utils/catchAsync');
const ResponseHandler = require('../utils/responseHandler');
const { NotFoundError } = require('../utils/AppError');

class CategoryController {
  // GET / — routes call getCategories
  getCategories = catchAsync(async (req, res) => {
    const categories = await Category.find({ isActive: true }).sort('displayOrder name');
    ResponseHandler.success(res, categories, 'Categories retrieved');
  });

  // GET /tree
  getCategoryTree = catchAsync(async (req, res) => {
    const categories = await Category.find({ isActive: true }).lean();
    const map = {};
    categories.forEach(c => { map[c._id] = { ...c, children: [] }; });
    const roots = [];
    categories.forEach(c => {
      if (c.parent && map[c.parent]) map[c.parent].children.push(map[c._id]);
      else roots.push(map[c._id]);
    });
    ResponseHandler.success(res, roots, 'Category tree retrieved');
  });

  // GET /featured
  getFeaturedCategories = catchAsync(async (req, res) => {
    const categories = await Category.find({ isActive: true, featured: true }).sort('displayOrder').limit(12);
    ResponseHandler.success(res, categories, 'Featured categories retrieved');
  });

  // GET /slug/:slug
  getCategoryBySlug = catchAsync(async (req, res) => {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true });
    if (!category) throw new NotFoundError('Category');
    ResponseHandler.success(res, category, 'Category retrieved');
  });

  // GET /:id
  getCategoryById = catchAsync(async (req, res) => {
    const category = await Category.findById(req.params.id);
    if (!category) throw new NotFoundError('Category');
    ResponseHandler.success(res, category, 'Category retrieved');
  });

  // POST /
  createCategory = catchAsync(async (req, res) => {
    const category = await Category.create(req.body);
    ResponseHandler.created(res, category, 'Category created');
  });

  // PATCH /:id
  updateCategory = catchAsync(async (req, res) => {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!category) throw new NotFoundError('Category');
    ResponseHandler.success(res, category, 'Category updated');
  });

  // DELETE /:id
  deleteCategory = catchAsync(async (req, res) => {
    const category = await Category.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!category) throw new NotFoundError('Category');
    ResponseHandler.noContent(res, 'Category deleted');
  });
}

module.exports = new CategoryController();
