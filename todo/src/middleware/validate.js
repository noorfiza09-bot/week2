const { body, validationResult } = require("express-validator");

// ─── VALIDATION RULES ──────────────────────────────────────────────────────────

const createTaskRules = [
  body("title")
    .notEmpty().withMessage("Title is required")
    .isString().withMessage("Title must be a string")
    .trim()
    .isLength({ max: 200 }).withMessage("Title cannot exceed 200 characters"),

  body("description")
    .optional()
    .isString().withMessage("Description must be a string")
    .trim()
    .isLength({ max: 1000 }).withMessage("Description cannot exceed 1000 characters"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high"]).withMessage("Priority must be low, medium, or high"),

  body("dueDate")
    .optional({ nullable: true })
    .isISO8601().withMessage("Due date must be a valid ISO 8601 date (e.g. 2024-12-31)"),

  body("tags")
    .optional()
    .isArray().withMessage("Tags must be an array"),
];

const updateTaskRules = [
  body("title")
    .optional()
    .isString().withMessage("Title must be a string")
    .trim()
    .notEmpty().withMessage("Title cannot be empty")
    .isLength({ max: 200 }).withMessage("Title cannot exceed 200 characters"),

  body("description")
    .optional()
    .isString().withMessage("Description must be a string")
    .trim()
    .isLength({ max: 1000 }).withMessage("Description cannot exceed 1000 characters"),

  body("completed")
    .optional()
    .isBoolean().withMessage("Completed must be true or false"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high"]).withMessage("Priority must be low, medium, or high"),

  body("dueDate")
    .optional({ nullable: true })
    .isISO8601().withMessage("Due date must be a valid ISO 8601 date"),

  body("tags")
    .optional()
    .isArray().withMessage("Tags must be an array"),
];

// ─── VALIDATION RESULT HANDLER ─────────────────────────────────────────────────
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

module.exports = { createTaskRules, updateTaskRules, validate };
