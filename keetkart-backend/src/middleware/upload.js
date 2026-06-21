/**
 * File Upload Middleware
 * Uses multer for multipart/form-data handling
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { ValidationError } = require('../utils/AppError');

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per file

// BUG FIX: this previously used multer.memoryStorage(), but productService.js
// reads `file.path` to build the saved image URL. memoryStorage() never sets
// `.path` (only `.buffer`), so every uploaded image silently fell through to
// the placeholder image and the actual upload was discarded. Use diskStorage
// so files are actually persisted locally. In production, swap this for a
// cloud storage destination (S3/Cloudinary) and have `f.path`/url building
// point at the resulting cloud URL instead.
const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'products');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ValidationError(`Invalid file type: ${file.mimetype}. Allowed: jpg, png, webp, gif`), false);
  }
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

/**
 * uploadSingle(fieldName) — single file upload
 */
const uploadSingle = (fieldName) => multerUpload.single(fieldName);

/**
 * uploadMultiple(fieldName, maxCount) — multiple files under one field
 */
const uploadMultiple = (fieldName, maxCount = 10) => multerUpload.array(fieldName, maxCount);

/**
 * uploadFields(fields) — multiple named fields
 * fields: [{ name: 'images', maxCount: 5 }, { name: 'thumbnail', maxCount: 1 }]
 */
const uploadFields = (fields) => multerUpload.fields(fields);

module.exports = { uploadSingle, uploadMultiple, uploadFields };
