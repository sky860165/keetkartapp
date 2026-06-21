/**
 * Advanced Application Error
 * Extended error with operational flag, code, and metadata
 */
class AppError extends Error {
  constructor(message, statusCode, code = null, metadata = {}) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.code = code || `ERR_${statusCode}`;
    this.metadata = metadata;
    this.timestamp = new Date().toISOString();

    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      status: this.status,
      message: this.message,
      code: this.code,
      ...(process.env.NODE_ENV === 'development' && { stack: this.stack }),
    };
  }
}

// Specific error types
class ValidationError extends AppError {
  constructor(message, metadata = {}) {
    super(message, 400, 'ERR_VALIDATION', metadata);
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed', metadata = {}) {
    super(message, 401, 'ERR_AUTH', metadata);
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Access denied', metadata = {}) {
    super(message, 403, 'ERR_FORBIDDEN', metadata);
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource', metadata = {}) {
    super(`${resource} not found`, 404, 'ERR_NOT_FOUND', metadata);
  }
}

class ConflictError extends AppError {
  constructor(message, metadata = {}) {
    super(message, 409, 'ERR_CONFLICT', metadata);
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests', metadata = {}) {
    super(message, 429, 'ERR_RATE_LIMIT', metadata);
  }
}

class PaymentError extends AppError {
  constructor(message = 'Payment processing failed', metadata = {}) {
    super(message, 402, 'ERR_PAYMENT', metadata);
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  PaymentError,
};