const express = require("express");
const router = express.Router();
const clipController = require("../controllers/clip.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { validate } = require("../middleware/validation.middleware");
const { createClipValidation } = require("../validators/schemas");

// Public routes
router.get("/share/:token", clipController.getClipByToken);
router.get("/embed/:token/code", clipController.getEmbedCode);

// Protected routes
router.use(authenticate);

router.post("/", createClipValidation, validate, clipController.createClip);
router.get("/user/clips", clipController.getUserClips);
router.put("/:id", clipController.updateClip);
router.delete("/:id", clipController.deleteClip);

module.exports = router;
