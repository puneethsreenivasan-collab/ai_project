import { validationResult } from "express-validator";

/**
 * Validates request data after express-validator rules run.
 * If validation errors exist, halts request with a 400 Bad Request.
 */
const validateMiddleware = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: errors.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
        value: err.value
      }))
    });
  }
  next();
};

export default validateMiddleware;
