import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Centralized Global Error Handling Middleware
 * Formats errors consistently, hides stack traces in production,
 * and sanitizes error messages.
 */
export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Internal Server Error';

  // Handle Mongoose Bad ObjectId (CastError)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = 'Resource not found: Invalid ID format';
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  // Handle Mongoose Duplicate Key Error
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value entered for ${field}. Please use another value.`;
  }

  // Handle JWT Error
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }

  // Handle JWT Token Expired
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token expired';
  }

  // Handle Multer upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File size exceeds maximum permitted limit (10MB)';
  }

  // Handle CORS Error
  if (err.message && err.message.includes('not allowed by CORS')) {
    statusCode = 403;
    message = 'Request origin not allowed by CORS policy';
  }

  // Log error using structured logger
  logger.error(`[${statusCode}] ${message}`, {
    method: req.method,
    url: req.originalUrl || req.url,
    ip: req.ip,
    error: err.name,
    details: err.message,
    ...(env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
  });

  // Sanitize internal server errors in production
  let sanitizedMessage = message;
  if (env.NODE_ENV === 'production' && statusCode >= 500) {
    sanitizedMessage = 'An unexpected internal server error occurred. Please try again later.';
  }

  // Build clean sanitized response payload
  const errorPayload = {
    success: false,
    statusCode,
    message: sanitizedMessage,
    timestamp: new Date().toISOString(),
  };

  // Only attach stack trace in development
  if (env.NODE_ENV === 'development') {
    errorPayload.stack = err.stack;
  }

  res.status(statusCode).json(errorPayload);
};

export default errorHandler;
