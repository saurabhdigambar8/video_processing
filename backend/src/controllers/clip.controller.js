const Clip = require("../models/Clip");
const Video = require("../models/Video");
const { addClipJob } = require("../workers/clip.worker");
const logger = require("../config/logger");

class ClipController {
  // Create clip
  async createClip(req, res) {
    try {
      const { videoId, startTime, endTime, title, description } = req.body;
      const userId = req.user.id;

      // Validate times
      if (startTime >= endTime) {
        return res.status(400).json({
          success: false,
          message: "Start time must be less than end time",
        });
      }

      if (endTime - startTime > 60) {
        return res.status(400).json({
          success: false,
          message: "Clip duration cannot exceed 60 seconds",
        });
      }

      // Verify video exists and user has access
      const video = await Video.findOne({
        _id: videoId,
        userId,
        status: "ready",
        isDeleted: false,
      });

      if (!video) {
        return res.status(404).json({
          success: false,
          message: "Video not found or not accessible",
        });
      }

      // Verify times are within video duration
      if (video.metadata?.duration && endTime > video.metadata.duration) {
        return res.status(400).json({
          success: false,
          message: "End time exceeds video duration",
        });
      }

      // Create clip document
      const clip = await Clip.create({
        parentVideoId: videoId,
        userId,
        title: title || `Clip from ${video.title}`,
        description: description || "",
        startTime: parseFloat(startTime),
        endTime: parseFloat(endTime),
        duration: parseFloat(endTime) - parseFloat(startTime),
        status: "processing",
      });

      // Add to processing queue
      await addClipJob(
        clip._id.toString(),
        videoId,
        parseFloat(startTime),
        parseFloat(endTime),
        userId
      );

      logger.info(`Clip creation initiated: ${clip._id}`);

      res.status(201).json({
        success: true,
        message: "Clip creation started",
        data: { clip },
      });
    } catch (error) {
      logger.error("Create clip error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create clip",
        error: error.message,
      });
    }
  }

  // Get clip by share token
  async getClipByToken(req, res) {
    try {
      const { token } = req.params;

      const clip = await Clip.findOne({
        shareToken: token,
        status: "ready",
        isDeleted: false,
      })
        .populate("parentVideoId", "title userId")
        .populate("userId", "name avatar");

      if (!clip) {
        return res.status(404).json({
          success: false,
          message: "Clip not found",
        });
      }

      // Check if expired
      if (clip.expiresAt && clip.expiresAt < new Date()) {
        return res.status(410).json({
          success: false,
          message: "Clip has expired",
        });
      }

      // Increment views
      clip.views += 1;
      await clip.save();

      res.json({
        success: true,
        data: { clip },
      });
    } catch (error) {
      logger.error("Get clip by token error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get clip",
        error: error.message,
      });
    }
  }

  // Get user clips
  async getUserClips(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10, videoId } = req.query;

      const query = { userId, isDeleted: false };
      if (videoId) query.parentVideoId = videoId;

      const clips = await Clip.find(query)
        .populate("parentVideoId", "title thumbnail")
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const count = await Clip.countDocuments(query);

      res.json({
        success: true,
        data: {
          clips,
          totalPages: Math.ceil(count / limit),
          currentPage: parseInt(page),
          total: count,
        },
      });
    } catch (error) {
      logger.error("Get user clips error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get clips",
        error: error.message,
      });
    }
  }

  // Update clip
  async updateClip(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const { title, description, expiresAt, embedEnabled } = req.body;

      const clip = await Clip.findOneAndUpdate(
        { _id: id, userId },
        { title, description, expiresAt, embedEnabled },
        { new: true, runValidators: true }
      );

      if (!clip) {
        return res.status(404).json({
          success: false,
          message: "Clip not found",
        });
      }

      res.json({
        success: true,
        message: "Clip updated successfully",
        data: { clip },
      });
    } catch (error) {
      logger.error("Update clip error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update clip",
        error: error.message,
      });
    }
  }

  // Delete clip
  async deleteClip(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const clip = await Clip.findOne({ _id: id, userId });

      if (!clip) {
        return res.status(404).json({
          success: false,
          message: "Clip not found",
        });
      }

      // Soft delete
      clip.isDeleted = true;
      await clip.save();

      // Remove from parent video
      await Video.findByIdAndUpdate(clip.parentVideoId, {
        $pull: { clips: clip._id },
      });

      logger.info(`Clip ${id} deleted`);

      res.json({
        success: true,
        message: "Clip deleted successfully",
      });
    } catch (error) {
      logger.error("Delete clip error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete clip",
        error: error.message,
      });
    }
  }

  // Get embed code
  async getEmbedCode(req, res) {
    try {
      const { token } = req.params;

      const clip = await Clip.findOne({
        shareToken: token,
        status: "ready",
        embedEnabled: true,
        isDeleted: false,
      });

      if (!clip) {
        return res.status(404).json({
          success: false,
          message: "Clip not found or embed disabled",
        });
      }

      const embedCode = `<iframe src="${process.env.APP_URL}/embed/clip/${token}" width="640" height="360" frameborder="0" allowfullscreen></iframe>`;

      res.json({
        success: true,
        data: { embedCode },
      });
    } catch (error) {
      logger.error("Get embed code error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get embed code",
        error: error.message,
      });
    }
  }
}

module.exports = new ClipController();
