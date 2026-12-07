import { body, param, query } from "express-validator";

export const createTaskValidator = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Task title is required")
    .isLength({ max: 150 })
    .withMessage("Task title cannot exceed 150 characters"),
  body("description")
    .optional()
    .trim(),
  body("category")
    .optional()
    .isIn(["Work", "Personal", "Study", "Other"])
    .withMessage("Category must be one of Work, Personal, Study, Other"),
  body("priority")
    .optional()
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority must be one of Low, Medium, High"),
  body("status")
    .optional()
    .isIn(["Todo", "In Progress", "Under Review", "Completed", "Needs Revision"])
    .withMessage("Status must be one of Todo, In Progress, Under Review, Completed, Needs Revision"),
  body("dueDate")
    .notEmpty()
    .withMessage("Due date is required")
    .isISO8601()
    .withMessage("Due date must be a valid ISO 8601 date (e.g., YYYY-MM-DD)"),
  body("tags")
    .optional()
    .isArray()
    .withMessage("Tags must be an array of strings"),
  body("assignedTo")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Invalid assignedTo user ID"),
  body("assignedRole")
    .optional()
    .isIn([
      "Reporting Manager",
      "Admin",
      "CTO",
      "Trainer",
      "Mentor",
      "Support Mentor",
      "Placement Team",
      "Student",
      "General"
    ])
    .withMessage("Invalid assigned role"),
  body("batch")
    .optional()
    .trim(),
  body("taskType")
    .optional()
    .isIn([
      "Curriculum",
      "Student Assignment",
      "Mock Interview",
      "Placement Drive",
      "Mentorship",
      "Support Session",
      "General"
    ])
    .withMessage("Invalid task type"),
  body("estimatedHours")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Estimated hours must be a positive number")
];

export const updateTaskValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid task ID format"),
  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Task title cannot be empty")
    .isLength({ max: 150 })
    .withMessage("Task title cannot exceed 150 characters"),
  body("description")
    .optional()
    .trim(),
  body("category")
    .optional()
    .isIn(["Work", "Personal", "Study", "Other"])
    .withMessage("Category must be one of Work, Personal, Study, Other"),
  body("priority")
    .optional()
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority must be one of Low, Medium, High"),
  body("status")
    .optional()
    .isIn(["Todo", "In Progress", "Under Review", "Completed", "Needs Revision"])
    .withMessage("Status must be one of Todo, In Progress, Under Review, Completed, Needs Revision"),
  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("Due date must be a valid ISO 8601 date"),
  body("tags")
    .optional()
    .isArray()
    .withMessage("Tags must be an array"),
  body("assignedTo")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Invalid assignedTo user ID"),
  body("assignedRole")
    .optional()
    .isIn([
      "Reporting Manager",
      "Admin",
      "CTO",
      "Trainer",
      "Mentor",
      "Support Mentor",
      "Placement Team",
      "Student",
      "General"
    ])
    .withMessage("Invalid assigned role"),
  body("batch")
    .optional()
    .trim(),
  body("taskType")
    .optional()
    .isIn([
      "Curriculum",
      "Student Assignment",
      "Mock Interview",
      "Placement Drive",
      "Mentorship",
      "Support Session",
      "General"
    ])
    .withMessage("Invalid task type"),
  body("estimatedHours")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Estimated hours must be a positive number")
];

export const updateTaskStatusValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid task ID format"),
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(["Todo", "In Progress", "Under Review", "Completed", "Needs Revision"])
    .withMessage("Status must be one of Todo, In Progress, Under Review, Completed, Needs Revision")
];

export const submitTaskValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid task ID format"),
  body("submissionUrl")
    .optional()
    .trim(),
  body("submissionNotes")
    .optional()
    .trim()
];

export const reviewTaskValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid task ID format"),
  body("status")
    .notEmpty()
    .isIn(["Completed", "Needs Revision"])
    .withMessage("Review status must be either 'Completed' (Approved) or 'Needs Revision'"),
  body("reviewFeedback")
    .optional()
    .trim()
];

export const taskIdParamValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid task ID format")
];
