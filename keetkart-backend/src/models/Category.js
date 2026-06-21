/**
 * Category Model - Advanced
 * Multi-level hierarchy with SEO and analytics
 */
const mongoose = require('mongoose');
const slugify = require('slugify');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters'],
    index: true,
  },
  slug: {
    type: String,
    unique: true,
    index: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  image: { type: String, default: '' },
  icon: { type: String, default: '' },
  banner: { type: String, default: '' },

  // SEO
  metaTitle: { type: String, trim: true, maxlength: 60, default: '' },
  metaDescription: { type: String, trim: true, maxlength: 160, default: '' },
  metaKeywords: [{ type: String, trim: true, lowercase: true }],

  // Hierarchy
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
    index: true,
  },
  ancestors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  level: { type: Number, default: 0, min: 0, max: 4, index: true },

  // Display
  isActive: { type: Boolean, default: true, index: true },
  displayOrder: { type: Number, default: 0, index: true },
  featured: { type: Boolean, default: false, index: true },
  showInMenu: { type: Boolean, default: true },
  showInFooter: { type: Boolean, default: false },

  // Stats
  productCount: { type: Number, default: 0, min: 0 },
  viewCount: { type: Number, default: 0, min: 0 },

  // Admin
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Compound Indexes
categorySchema.index({ isActive: 1, displayOrder: 1, name: 1 });
categorySchema.index({ parent: 1, isActive: 1, level: 1 });
categorySchema.index({ featured: 1, isActive: 1 });
categorySchema.index({ showInMenu: 1, isActive: 1, displayOrder: 1 });

// Pre-save: Generate slug and level
categorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true, remove: /[*+~.()\'"!:@]/g });
    if (!this.metaTitle) this.metaTitle = this.name.substring(0, 60);
    if (!this.metaDescription) {
      this.metaDescription = this.description ? this.description.substring(0, 160) : `Shop ${this.name} at Keetkart`;
    }
  }
  if (this.isModified('parent') && !this.parent) {
    this.level = 0;
    this.ancestors = [];
  }
  next();
});

categorySchema.pre('save', async function(next) {
  if (this.isModified('parent') && this.parent) {
    const parent = await mongoose.model('Category').findById(this.parent).select('level ancestors');
    if (!parent) return next(new Error('Parent category not found'));
    this.level = parent.level + 1;
    if (this.level > 4) return next(new Error('Maximum nesting depth is 4 levels'));
    this.ancestors = [...parent.ancestors, parent._id];
  }
  next();
});

// Virtuals
categorySchema.virtual('children', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parent',
  justOne: false,
});

// Instance Methods
categorySchema.methods.getBreadcrumb = async function() {
  if (!this.ancestors?.length) return [{ _id: this._id, name: this.name, slug: this.slug }];
  const ancestors = await mongoose.model('Category').find({ _id: { $in: this.ancestors } }).select('name slug').lean();
  return [...ancestors, { _id: this._id, name: this.name, slug: this.slug }];
};

categorySchema.methods.hasChildren = async function() {
  return (await mongoose.model('Category').countDocuments({ parent: this._id })) > 0;
};

// Static Methods
categorySchema.statics.getTree = async function(parentId = null, maxDepth = 4) {
  const match = { parent: parentId };
  if (process.env.NODE_ENV === 'production') match.isActive = true;

  const categories = await this.aggregate([
    { $match: match },
    { $sort: { displayOrder: 1, name: 1 } },
    {
      $graphLookup: {
        from: 'categories',
        startWith: '$_id',
        connectFromField: '_id',
        connectToField: 'parent',
        as: 'descendants',
        maxDepth: maxDepth - 1,
        depthField: 'depth',
      },
    },
  ]);

  const buildTree = (items, pid) =>
    items
      .filter(i => (pid === null ? i.parent === null : i.parent?.toString() === pid?.toString()))
      .map(i => ({ ...i, children: buildTree(items, i._id) }));

  return buildTree(categories, parentId);
};

categorySchema.statics.getFeatured = function(limit = 8) {
  return this.find({ featured: true, isActive: true })
    .sort({ displayOrder: 1 })
    .limit(limit)
    .select('name slug image icon productCount')
    .lean();
};

module.exports = mongoose.model('Category', categorySchema);