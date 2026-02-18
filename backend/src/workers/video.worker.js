const Queue = require("bull");
const Video = require("../models/Video");
const transcodingService = require("../services/transcoding.service");
const storageService = require("../services/storage.service");
const logger = require("../config/logger");
const {
  emitProcessingProgress,
  emitProcessingComplete,
  emitProcessingError,
} = require("../config/socket");
const fs = require("fs").promises;

const videoQueue = new Queue("video-processing", {
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

// Process video jobs
videoQueue.process(async (job) => {
  const { videoId, filePath, userId } = job.data;

  logger.info(`Starting video processing for video ${videoId}`);

  try {
    // Update status to processing
    await Video.findByIdAndUpdate(videoId, {
      status: "processing",
      processingProgress: 0,
      processingStage: "transcode",
    });

    // Emit initial progress
    emitProcessingProgress(userId, videoId, 0);

    // Process video with progress tracking
    const results = await transcodingService.processVideo(
      filePath,
      videoId,
      async (progress) => {
        await Video.findByIdAndUpdate(videoId, {
          processingProgress: Math.round(progress),
        });
        emitProcessingProgress(userId, videoId, Math.round(progress));
        job.progress(Math.round(progress));
      }
    );

    // Extract video info
    const videoInfo = transcodingService.extractVideoInfo(results.metadata);

    // Upload processed files to storage
    logger.info(`Uploading processed files for video ${videoId}`);
    await Video.findByIdAndUpdate(videoId, {
      processingStage: "upload",
    });

    const uploadedFiles = await storageService.uploadProcessedVideo(
      videoId,
      results
    );

    // Update video document with all information
    const updatedVideo = await Video.findByIdAndUpdate(
      videoId,
      {
        status: "ready",
        processingProgress: 100,
        processingStage: "complete",
        thumbnail: uploadedFiles.thumbnail,
        previewGif: uploadedFiles.previewGif,
        formats: uploadedFiles.formats,
        hlsPlaylist: uploadedFiles.hls,
        metadata: {
          codec: videoInfo.codec,
          duration: videoInfo.duration,
          framerate: videoInfo.framerate,
          aspectRatio: videoInfo.aspectRatio,
          audioCodec: videoInfo.audioCodec,
          bitrate: videoInfo.bitrate,
          fileSize: videoInfo.fileSize,
        },
      },
      { new: true }
    );

    // Clean up local files
    await fs.unlink(filePath);
    await transcodingService.cleanup(videoId);

    // Emit completion
    emitProcessingComplete(userId, videoId, updatedVideo);

    logger.info(`Video processing completed for video ${videoId}`);

    // Add caption generation job if audio was extracted
    if (results.audioPath) {
      const captionQueue = require("./caption.worker");
      await captionQueue.addCaptionJob(videoId, results.audioPath, userId);
    }

    return { success: true, videoId };
  } catch (error) {
    logger.error(`Video processing failed for video ${videoId}:`, error);

    // Update video status to failed
    await Video.findByIdAndUpdate(videoId, {
      status: "failed",
      errorMessage: error.message,
    });

    // Emit error
    emitProcessingError(userId, videoId, error);

    // Clean up on error
    try {
      await fs.unlink(filePath);
      await transcodingService.cleanup(videoId);
    } catch (cleanupError) {
      logger.error("Cleanup error:", cleanupError);
    }

    throw error;
  }
});

// Event listeners
videoQueue.on("completed", (job, result) => {
  logger.info(
    `Job ${job.id} completed successfully for video ${result.videoId}`
  );
});

videoQueue.on("failed", (job, err) => {
  logger.error(`Job ${job.id} failed:`, err.message);
});

videoQueue.on("stalled", (job) => {
  logger.warn(`Job ${job.id} has stalled`);
});

// Add video to processing queue
const addVideoJob = async (videoId, filePath, userId) => {
  return await videoQueue.add(
    {
      videoId,
      filePath,
      userId,
    },
    {
      jobId: videoId,
    }
  );
};

// Get job status
const getJobStatus = async (videoId) => {
  const job = await videoQueue.getJob(videoId);
  if (!job) return null;

  const state = await job.getState();
  const progress = job.progress();

  return {
    state,
    progress,
    data: job.data,
  };
};

module.exports = {
  videoQueue,
  addVideoJob,
  getJobStatus,
};
