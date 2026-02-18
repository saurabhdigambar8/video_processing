const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authLimiter } = require("../middleware/rateLimit.middleware");
const { validate } = require("../middleware/validation.middleware");
const {
  registerValidation,
  loginValidation,
} = require("../validators/schemas");

router.post(
  "/register",
  authLimiter,
  registerValidation,
  validate,
  authController.register
);
router.post(
  "/login",
  authLimiter,
  loginValidation,
  validate,
  authController.login
);
router.get("/me", authenticate, authController.getMe);
router.put("/profile", authenticate, authController.updateProfile);
router.put("/change-password", authenticate, authController.changePassword);
router.post("/logout", authenticate, authController.logout);

module.exports = router;
