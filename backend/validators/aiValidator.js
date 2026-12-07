import { body } from "express-validator";

export const generateDescriptionValidator = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Task title is required")
    .isLength({ max: 200 })
    .withMessage("Task title cannot exceed 200 characters")
];

export const dailyPlanValidator = [
  body("availableHours")
    .notEmpty()
    .withMessage("Available hours is required")
    .isFloat({ min: 1, max: 24 })
    .withMessage("Available hours must be between 1 and 24"),
  body("date")
    .optional()
    .isISO8601()
    .withMessage("Date must be a valid ISO 8601 format (YYYY-MM-DD)")
];

export const chatValidator = [
  body("message")
    .trim()
    .notEmpty()
    .withMessage("Message is required")
    .isLength({ max: 1000 })
    .withMessage("Message cannot exceed 1000 characters")
];
