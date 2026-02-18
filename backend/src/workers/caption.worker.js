const Queue = require("bull");
const Video = require("../models/Video");
const captionService = require("../services/caption.service");
const storageService = require("../services/storage.service");
const logger = require("../config/logger");
const { emitToUser } = require("../config/socket");
const fs = require("fs").promises;

const captionQueue = new Queue("caption-generation", {
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
  },
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

// Process caption generation jobs
captionQueue.process(async (job) => {
  const { videoId, audioPath, userId } = job.data;

  logger.info(`Starting caption generation for video ${videoId}`);

  try {
    // Update processing stage
    await Video.findByIdAndUpdate(videoId, {
      processingStage: "caption",
    });

    // Generate captions using Whisper
    const transcription = await captionService.generateCaptions(audioPath);

    // Save caption files
    const captionFiles = await captionService.saveCaptionFiles(
      videoId,
      transcription
    );

    // Upload caption files to storage
    const vttUrl = await storageService.uploadFile(
      captionFiles.vtt,
      `videos/${videoId}/captions/captions.vtt`,
      "text/vtt"
    );

    const srtUrl = await storageService.uploadFile(
      captionFiles.srt,
      `videos/${videoId}/captions/captions.srt`,
      "text/plain"
    );

    // Extract full transcript
    const transcript = captionService.extractTranscript(transcription);

    // Update video with captions and transcript
    await Video.findByIdAndUpdate(videoId, {
      captions: [
        {
          language: "en",
          url: vttUrl,
          s3Key: `videos/${videoId}/captions/captions.vtt`,
          format: "vtt",
        },
        {
          language: "en",
          url: srtUrl,
          s3Key: `videos/${videoId}/captions/captions.srt`,
          format: "srt",
        },
      ],
      transcript,
      transcriptTimestamps: transcription.segments,
      hasTranscript: true,
    });

    // Clean up local files
    await fs.unlink(audioPath);
    await fs.unlink(captionFiles.vtt);
    await fs.unlink(captionFiles.srt);

    // Notify user
    emitToUser(userId, "captions:complete", {
      videoId,
      message: "Captions generated successfully",
    });

    logger.info(`Caption generation completed for video ${videoId}`);

    return { success: true, videoId };
  } catch (error) {
    logger.error(`Caption generation failed for video ${videoId}:`, error);

    // Clean up on error
    try {
      await fs.unlink(audioPath);
    } catch (cleanupError) {
      logger.error("Cleanup error:", cleanupError);
    }

    // Don't fail the entire process if captions fail
    logger.warn("Continuing without captions");
    return { success: false, videoId, error: error.message };
  }
});

// Event listeners
captionQueue.on("completed", (job, result) => {
  logger.info(`Caption job ${job.id} completed for video ${result.videoId}`);
});

captionQueue.on("failed", (job, err) => {
  logger.error(`Caption job ${job.id} failed:`, err.message);
});

// Add caption generation job
const addCaptionJob = async (videoId, audioPath, userId) => {
  return await captionQueue.add(
    {
      videoId,
      audioPath,
      userId,
    },
    {
      jobId: `caption-${videoId}`,
      delay: 2000, // Wait 2 seconds before starting
    }
  );
};

module.exports = {
  captionQueue,
  addCaptionJob,
};
