const analyticsService = require("../services/analytics.service");
const Video = require("../models/Video");
const logger = require("../config/logger");
const { v4: uuidv4 } = require("uuid");

class AnalyticsController {
  // Track video view
  async trackView(req, res) {
    try {
      const { videoId } = req.body;
      const userId = req.user?.id;
      const sessionId = req.body.sessionId || uuidv4();

      // Verify video exists and is accessible
      const video = await Video.findOne({
        _id: videoId,
        status: "ready",
        isDeleted: false,
      });

      if (!video) {
        return res.status(404).json({
          success: false,
          message: "Video not found",
        });
      }

      // Check access for private videos
      if (
        video.visibility === "private" &&
        video.userId.toString() !== userId
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      // Track the view
      const analytics = await analyticsService.trackView(
        videoId,
        sessionId,
        userId,
        req
      );

      res.json({
        success: true,
        data: {
          analyticsId: analytics._id,
          sessionId,
        },
      });
    } catch (error) {
      logger.error("Track view error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to track view",
        error: error.message,
      });
    }
  }

  // Track watch progress
  async trackProgress(req, res) {
    try {
      const { analyticsId, watchDuration, completionPercentage, timestamp } =
        req.body;

      const retentionPoint = timestamp
        ? {
            timestamp: parseFloat(timestamp),
            percentage: parseFloat(completionPercentage),
          }
        : null;

      await analyticsService.updateProgress(
        analyticsId,
        parseInt(watchDuration),
        parseFloat(completionPercentage),
        retentionPoint
      );

      res.json({
        success: true,
        message: "Progress tracked",
      });
    } catch (error) {
      logger.error("Track progress error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to track progress",
        error: error.message,
      });
    }
  }

  // Complete view (final update)
  async completeView(req, res) {
    try {
      const { analyticsId, videoId, watchDuration, completionPercentage } =
        req.body;

      await analyticsService.updateProgress(
        analyticsId,
        parseInt(watchDuration),
        parseFloat(completionPercentage)
      );

      // Update video average watch duration
      await analyticsService.updateVideoAverageWatchDuration(videoId);

      res.json({
        success: true,
        message: "View completed",
      });
    } catch (error) {
      logger.error("Complete view error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to complete view",
        error: error.message,
      });
    }
  }

  // Get video analytics
  async getVideoAnalytics(req, res) {
    try {
      const { videoId } = req.params;
      const { period = "7d" } = req.query;
      const userId = req.user.id;

      // Verify video belongs to user
      const video = await Video.findOne({ _id: videoId, userId });
      if (!video) {
        return res.status(404).json({
          success: false,
          message: "Video not found",
        });
      }

      const analytics = await analyticsService.getVideoAnalytics(
        videoId,
        period
      );

      res.json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      logger.error("Get video analytics error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get analytics",
        error: error.message,
      });
    }
  }

  // Get dashboard summary
  async getDashboard(req, res) {
    try {
      const userId = req.user.id;
      const { period = "7d" } = req.query;

      const summary = await analyticsService.getDashboardSummary(
        userId,
        period
      );

      res.json({
        success: true,
        data: summary,
      });
    } catch (error) {
      logger.error("Get dashboard error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get dashboard",
        error: error.message,
      });
    }
  }

  // Get top videos
  async getTopVideos(req, res) {
    try {
      const userId = req.user.id;
      const { limit = 5, period = "7d" } = req.query;

      const topVideos = await analyticsService.getTopVideos(
        userId,
        parseInt(limit),
        period
      );

      res.json({
        success: true,
        data: { videos: topVideos },
      });
    } catch (error) {
      logger.error("Get top videos error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get top videos",
        error: error.message,
      });
    }
  }
}

module.exports = new AnalyticsController();
