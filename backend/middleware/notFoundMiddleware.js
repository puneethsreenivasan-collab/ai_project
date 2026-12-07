/**
 * Fallback middleware for undefined routes
 */
const notFoundMiddleware = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
};

export default notFoundMiddleware;
