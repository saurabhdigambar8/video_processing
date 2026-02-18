const express = require("express");
const router = express.Router();
const analyticsController = require("../controllers/analytics.controller");
const { authenticate, optionalAuth } = require("../middleware/auth.middleware");
const { analyticsLimiter } = require("../middleware/rateLimit.middleware");
const { validate } = require("../middleware/validation.middleware");
const { trackViewValidation } = require("../validators/schemas");

// Public tracking routes
router.post(
  "/track-view",
  analyticsLimiter,
  optionalAuth,
  trackViewValidation,
  validate,
  analyticsController.trackView
);
router.post(
  "/track-progress",
  analyticsLimiter,
  analyticsController.trackProgress
);
router.post(
  "/complete-view",
  analyticsLimiter,
  analyticsController.completeView
);

// Protected analytics routes
router.use(authenticate);

router.get("/dashboard", analyticsController.getDashboard);
router.get("/top-videos", analyticsController.getTopVideos);
router.get("/video/:videoId", analyticsController.getVideoAnalytics);

module.exports = router;
