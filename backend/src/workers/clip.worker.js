const Queue = require("bull");
const Clip = require("../models/Clip");
const Video = require("../models/Video");
const transcodingService = require("../services/transcoding.service");
const storageService = require("../services/storage.service");
const logger = require("../config/logger");
const { emitToUser } = require("../config/socket");
const fs = require("fs").promises;
const path = require("path");

const clipQueue = new Queue("clip-generation", {
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
  },
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

// Process clip generation jobs
clipQueue.process(async (job) => {
  const { clipId, videoId, startTime, endTime, userId } = job.data;

  logger.info(`Starting clip generation for clip ${clipId}`);

  try {
    // Get parent video
    const video = await Video.findById(videoId);
    if (!video) {
      throw new Error("Parent video not found");
    }

    // Download original video file
    const tempDir = path.join(__dirname, "../../uploads/temp");
    await fs.mkdir(tempDir, { recursive: true });

    const videoPath = path.join(tempDir, `${videoId}.mp4`);
    await storageService.downloadFile(video.originalFile.s3Key, videoPath);

    // Generate clip
    const outputPath = path.join(tempDir, `clip-${clipId}.mp4`);
    const result = await transcodingService.trimVideo(
      videoPath,
      startTime,
      endTime,
      outputPath
    );

    // Generate thumbnail for clip
    const thumbnailPath = path.join(tempDir, `clip-${clipId}-thumb.jpg`);
    const thumbnails = await transcodingService.generateThumbnails(
      outputPath,
      `clip-${clipId}`,
      1
    );

    // Upload clip and thumbnail to storage
    const clipUrl = await storageService.uploadFile(
      outputPath,
      `clips/${clipId}.mp4`,
      "video/mp4"
    );

    const thumbnailUrl = await storageService.uploadFile(
      thumbnails[0],
      `clips/${clipId}-thumb.jpg`,
      "image/jpeg"
    );

    // Update clip document
    const updatedClip = await Clip.findByIdAndUpdate(
      clipId,
      {
        status: "ready",
        url: clipUrl,
        s3Key: `clips/${clipId}.mp4`,
        thumbnail: thumbnailUrl,
        thumbnailS3Key: `clips/${clipId}-thumb.jpg`,
        fileSize: result.size,
      },
      { new: true }
    );

    // Add clip reference to parent video
    await Video.findByIdAndUpdate(videoId, {
      $addToSet: { clips: clipId },
    });

    // Clean up local files
    await fs.unlink(videoPath);
    await fs.unlink(outputPath);
    await fs.unlink(thumbnails[0]);

    // Notify user
    emitToUser(userId, "clip:complete", {
      clipId,
      clip: updatedClip,
      message: "Clip created successfully",
    });

    logger.info(`Clip generation completed for clip ${clipId}`);

    return { success: true, clipId };
  } catch (error) {
    logger.error(`Clip generation failed for clip ${clipId}:`, error);

    // Update clip status to failed
    await Clip.findByIdAndUpdate(clipId, {
      status: "failed",
      errorMessage: error.message,
    });

    // Notify user of error
    emitToUser(userId, "clip:error", {
      clipId,
      error: error.message,
    });

    throw error;
  }
});

// Event listeners
clipQueue.on("completed", (job, result) => {
  logger.info(`Clip job ${job.id} completed for clip ${result.clipId}`);
});

clipQueue.on("failed", (job, err) => {
  logger.error(`Clip job ${job.id} failed:`, err.message);
});

// Add clip generation job
const addClipJob = async (clipId, videoId, startTime, endTime, userId) => {
  return await clipQueue.add(
    {
      clipId,
      videoId,
      startTime,
      endTime,
      userId,
    },
    {
      jobId: clipId,
    }
  );
};

module.exports = {
  clipQueue,
  addClipJob,
};
