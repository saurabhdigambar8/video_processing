const express = require("express");
const router = express.Router();
const videoController = require("../controllers/video.controller");
const uploadService = require("../services/upload.service");
const { authenticate, optionalAuth } = require("../middleware/auth.middleware");
const { uploadLimiter } = require("../middleware/rateLimit.middleware");
const { validate } = require("../middleware/validation.middleware");
const {
  initiateUploadValidation,
  updateVideoValidation,
} = require("../validators/schemas");

// Public routes
router.get("/public", videoController.getPublicVideos);
router.get("/:id", optionalAuth, videoController.getVideo);

// Protected routes
router.use(authenticate);

router.post(
  "/initiate-upload",
  uploadLimiter,
  initiateUploadValidation,
  validate,
  videoController.initiateUpload
);
router.post(
  "/upload-chunk",
  uploadLimiter,
  uploadService.getMulterConfig().single("chunk"),
  videoController.uploadChunk
);
router.post("/complete-upload", uploadLimiter, videoController.completeUpload);
router.get("/upload-status/:uploadId", videoController.getUploadedChunks);

router.get("/user/videos", videoController.getUserVideos);
router.put(
  "/:id",
  updateVideoValidation,
  validate,
  videoController.updateVideo
);
router.delete("/:id", videoController.deleteVideo);

router.get("/search/transcript", videoController.searchTranscript);

module.exports = router;
