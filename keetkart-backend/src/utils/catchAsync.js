/**
 * Async Error Handler
 * Wraps async functions to catch errors
 */
const logger = require('./logger');

const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      logger.error('Async Error:', { 
        message: err.message, 
        stack: err.stack,
        path: req.path,
        method: req.method,
        user: req.user?._id,
      });
      next(err);
    });
  };
};

module.exports = catchAsync;