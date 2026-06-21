/**
 * Advanced Response Handler
 * Standardized API responses with metadata
 */
class ResponseHandler {
  static success(res, data, message = 'Success', statusCode = 200, meta = {}) {
    return res.status(statusCode).json({
      status: 'success',
      message,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        requestId: res.locals?.requestId,
        ...meta,
      },
    });
  }

  static paginated(res, data, pagination, message = 'Success', meta = {}) {
    return res.status(200).json({
      status: 'success',
      message,
      data,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(pagination.total / pagination.limit),
        total: pagination.total,
        hasNextPage: pagination.page * pagination.limit < pagination.total,
        hasPrevPage: pagination.page > 1,
        nextPage: pagination.page * pagination.limit < pagination.total ? pagination.page + 1 : null,
        prevPage: pagination.page > 1 ? pagination.page - 1 : null,
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: res.locals?.requestId,
        ...meta,
      },
    });
  }

  static created(res, data, message = 'Resource created successfully', meta = {}) {
    return this.success(res, data, message, 201, meta);
  }

  static accepted(res, data, message = 'Request accepted', meta = {}) {
    return this.success(res, data, message, 202, meta);
  }

  static noContent(res, message = 'Resource deleted successfully') {
    return res.status(204).json({
      status: 'success',
      message,
      meta: { timestamp: new Date().toISOString() },
    });
  }

  static file(res, buffer, filename, contentType) {
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(buffer);
  }
}

module.exports = ResponseHandler;