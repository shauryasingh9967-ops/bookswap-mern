const AppError = require('../utils/AppError');

// 404 for any route that did not match.
const notFound = (req, _res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

// Converts known library errors into clean AppErrors.
const normalizeError = (err) => {
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError(details.map((d) => d.message).join('. '), 400, details);
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    const msg = field === 'email' ? 'This email is already registered' : `Duplicate value for ${field}`;
    return new AppError(msg, 409);
  }
  if (err.name === 'CastError') return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  if (err.name === 'TokenExpiredError') return new AppError('Session expired. Please log in again', 401);
  if (err.name === 'JsonWebTokenError') return new AppError('Invalid token. Please log in again', 401);
  if (err.type === 'entity.parse.failed') return new AppError('Malformed JSON body', 400);
  return err;
};

// Centralised error handler: every error in the app ends up here.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  const error = normalizeError(err);
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') console.error(err);
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && !error.isOperational ? 'Something went wrong on our side' : error.message,
    ...(error.details && { errors: error.details }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
