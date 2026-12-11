function errorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({
      error: 'Validation failed',
      details: messages
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid data format in request'
    });
  }

  console.error('Server error:', err);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal server error'
  });
}

module.exports = errorHandler;