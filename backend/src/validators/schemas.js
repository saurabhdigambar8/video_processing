const { body, param, query } = require("express-validator");

exports.registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

exports.loginValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

exports.initiateUploadValidation = [
  body("filename").trim().notEmpty().withMessage("Filename is required"),
  body("filesize")
    .isInt({ min: 1 })
    .withMessage("File size must be a positive number"),
  body("title")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Title must not exceed 200 characters"),
];

exports.updateVideoValidation = [
  param("id").isMongoId().withMessage("Invalid video ID"),
  body("title")
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage("Title must be between 1 and 200 characters"),
  body("visibility")
    .optional()
    .isIn(["public", "unlisted", "private"])
    .withMessage("Invalid visibility value"),
];

exports.createClipValidation = [
  body("videoId").isMongoId().withMessage("Invalid video ID"),
  body("startTime")
    .isFloat({ min: 0 })
    .withMessage("Start time must be a positive number"),
  body("endTime")
    .isFloat({ min: 0 })
    .withMessage("End time must be a positive number"),
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 200 })
    .withMessage("Title must not exceed 200 characters"),
];

exports.trackViewValidation = [
  body("videoId").isMongoId().withMessage("Invalid video ID"),
];
