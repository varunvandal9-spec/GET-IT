function errorHandler(err, req, res, next) {
  const statusCode = err.status || err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(`[${new Date().toISOString()}] API Error (${statusCode}):`, err.message);
  }

  let message = err.message || 'An unexpected server error occurred.';
  // Hide raw database internals on unexpected 500 errors
  if (statusCode === 500 && err.code && String(err.code).startsWith('SQLITE_')) {
    message = 'A database error occurred. Please try again.';
  }

  res.status(statusCode).json({
    success: false,
    ...(err.code && !String(err.code).startsWith('SQLITE_') ? { code: err.code } : {}),
    message
  });
}

module.exports = errorHandler;
