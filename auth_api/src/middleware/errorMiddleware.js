const { ApiError } = require('../utils/apiResponse');

/**
 * Handle specific Mongoose/JWT errors and convert to ApiError
 */
const handleCastError = (err) =>
  new ApiError(`Invalid ${err.path}: ${err.value}`, 400);

const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return new ApiError(`${field} '${value}' is already taken. Please use a different ${field}.`, 409);
};

const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return new ApiError(messages.join('. '), 400);
};

const handleJWTError = () =>
  new ApiError('Invalid token. Please log in again.', 401);

const handleJWTExpiredError = () =>
  new ApiError('Your session has expired. Please log in again.', 401);

/**
 * Global error handling middleware
 * Must be registered LAST in Express middleware chain
 */
const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.message = err.message || 'Internal Server Error';

  // Log error in development
  if (process.env.NODE_ENV === 'development') {
    console.error('💥 ERROR:', err);
    return res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.message,
      stack: err.stack,
      error: err,
    });
  }

  // Production: transform known errors
  let error = { ...err, message: err.message };

  if (error.name === 'CastError') error = handleCastError(error);
  if (error.code === 11000) error = handleDuplicateKeyError(error);
  if (error.name === 'ValidationError') error = handleValidationError(error);
  if (error.name === 'JsonWebTokenError') error = handleJWTError();
  if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();

  // Operational errors: send to client
  if (error.isOperational) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  // Programming/unknown errors: don't leak details
  console.error('💥 UNEXPECTED ERROR:', err);
  return res.status(500).json({
    success: false,
    message: 'Something went wrong. Please try again later.',
  });
};

/**
 * Handle 404 — routes not found
 */
const notFound = (req, res, next) => {
  const error = new ApiError(
    `Route '${req.originalUrl}' not found on this server.`,
    404
  );
  next(error);
};

module.exports = { globalErrorHandler, notFound };
