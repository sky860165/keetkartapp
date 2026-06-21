/**
 * Advanced Global Error Handler
 * Comprehensive error handling with logging and monitoring
 */
const logger = require('../utils/logger');
const { AppError, ValidationError, AuthenticationError, AuthorizationError, NotFoundError, ConflictError, RateLimitError, PaymentError } = require('../utils/AppError');
const { HTTP_STATUS } = require('../constants/httpStatus');

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new ValidationError(message, { path: err.path, value: err.value });
};

const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  const message = `${field} '${value}' already exists`;
  return new ConflictError(message, { field, value });
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map(el => ({ field: el.path, message: el.message }));
  const message = `Invalid input data: ${errors.map(e => e.message).join('. ')}`;
  return new ValidationError(message, { errors });
};

const handleJWTError = () => new AuthenticationError('Invalid token. Please log in again.');
const handleJWTExpiredError = () => new AuthenticationError('Your token has expired. Please log in again.');

const sendErrorDev = (err, res) => {
  res.status(err.statusCode || 500).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack,
    code: err.code,
    metadata: err.metadata,
    timestamp: err.timestamp,
  });
};

const sendErrorProd = (err, res) => {
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
      code: err.code,
      ...(err.metadata && Object.keys(err.metadata).length > 0 && { metadata: err.metadata }),
    });
  } else {
    logger.error('UNEXPECTED ERROR:', err);
    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      status: 'error',
      message: 'Something went wrong!',
      code: 'ERR_INTERNAL',
    });
  }
};

module.exports = (err, req, res, next) => {
  err.statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  err.status = err.status || 'error';

  // Log error with context
  logger.error('Error occurred:', {
    message: err.message,
    statusCode: err.statusCode,
    code: err.code,
    path: req.path,
    method: req.method,
    user: req.user?._id,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    stack: err.stack,
    metadata: err.metadata,
  });

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else {
    let error = { ...err, message: err.message };
    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();
    sendErrorProd(error, res);
  }
};