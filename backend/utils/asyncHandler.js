/**
 * Wraps asynchronous route handlers to catch exceptions
 * and forward them cleanly to Express error middleware.
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((err) => next(err));
  };
};

export default asyncHandler;
