const ffmpeg = require("fluent-ffmpeg");
const path = require("path");
const fs = require("fs").promises;
const logger = require("../config/logger");

class TranscodingService {
  constructor() {
    this.outputDir = path.join(__dirname, "../../outputs");
    this.qualities = [
      {
        name: "360p",
        width: 640,
        height: 360,
        bitrate: "750k",
        audioBitrate: "96k",
      },
      {
        name: "480p",
        width: 854,
        height: 480,
        bitrate: "1500k",
        audioBitrate: "128k",
      },
      {
        name: "720p",
        width: 1280,
        height: 720,
        bitrate: "2500k",
        audioBitrate: "128k",
      },
      {
        name: "1080p",
        width: 1920,
        height: 1080,
        bitrate: "5000k",
        audioBitrate: "192k",
      },
    ];
    this.initializeDirectory();
  }

  async initializeDirectory() {
    await fs.mkdir(this.outputDir, { recursive: true });
  }

  // Get video metadata using ffprobe
  async getVideoMetadata(filePath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          logger.error("FFprobe error:", err);
          reject(err);
        } else {
          resolve(metadata);
        }
      });
    });
  }

  // Extract video information
  extractVideoInfo(metadata) {
    const videoStream = metadata.streams.find((s) => s.codec_type === "video");
    const audioStream = metadata.streams.find((s) => s.codec_type === "audio");

    return {
      duration: metadata.format.duration,
      codec: videoStream?.codec_name,
      width: videoStream?.width,
      height: videoStream?.height,
      framerate: eval(videoStream?.r_frame_rate || "0"),
      bitrate: parseInt(metadata.format.bit_rate),
      audioCodec: audioStream?.codec_name,
      fileSize: metadata.format.size,
      aspectRatio: videoStream
        ? `${videoStream.width}:${videoStream.height}`
        : "unknown",
    };
  }

  // Generate multiple thumbnails
  async generateThumbnails(inputPath, videoId, count = 3) {
    const thumbnailDir = path.join(this.outputDir, videoId, "thumbnails");
    await fs.mkdir(thumbnailDir, { recursive: true });

    const thumbnails = [];
    const metadata = await this.getVideoMetadata(inputPath);
    const duration = metadata.format.duration;

    return new Promise((resolve, reject) => {
      const timestamps = [];
      for (let i = 0; i < count; i++) {
        timestamps.push(`${(duration / (count + 1)) * (i + 1)}`);
      }

      ffmpeg(inputPath)
        .screenshots({
          timestamps,
          filename: "thumb-%i.jpg",
          folder: thumbnailDir,
          size: "320x180",
        })
        .on("end", async () => {
          for (let i = 0; i < count; i++) {
            thumbnails.push(path.join(thumbnailDir, `thumb-${i + 1}.jpg`));
          }
          resolve(thumbnails);
        })
        .on("error", (err) => {
          logger.error("Thumbnail generation error:", err);
          reject(err);
        });
    });
  }

  // Generate preview GIF
  async generatePreviewGif(inputPath, outputPath, duration = 3) {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime("00:00:05")
        .setDuration(duration)
        .size("480x?")
        .fps(10)
        .format("gif")
        .on("end", () => resolve(outputPath))
        .on("error", (err) => {
          logger.error("GIF generation error:", err);
          reject(err);
        })
        .save(outputPath);
    });
  }

  // Transcode to specific quality
  async transcodeVideo(inputPath, quality, videoId, onProgress) {
    const outputDir = path.join(this.outputDir, videoId);
    await fs.mkdir(outputDir, { recursive: true });

    const outputFilename = `${quality.name}.mp4`;
    const outputPath = path.join(outputDir, outputFilename);

    return new Promise((resolve, reject) => {
      const command = ffmpeg(inputPath)
        .videoCodec("libx264")
        .audioCodec("aac")
        .size(`${quality.width}x${quality.height}`)
        .videoBitrate(quality.bitrate)
        .audioBitrate(quality.audioBitrate)
        .format("mp4")
        .outputOptions([
          "-preset medium",
          "-crf 23",
          "-movflags +faststart",
          "-profile:v main",
          "-level 4.0",
        ])
        .on("start", (commandLine) => {
          logger.info(`FFmpeg command: ${commandLine}`);
        })
        .on("progress", (progress) => {
          if (onProgress && progress.percent) {
            onProgress(Math.min(progress.percent, 99));
          }
        })
        .on("end", async () => {
          const stats = await fs.stat(outputPath);
          resolve({
            quality: quality.name,
            path: outputPath,
            size: stats.size,
            bitrate: quality.bitrate,
            codec: "h264",
          });
        })
        .on("error", (err) => {
          logger.error(`Transcoding error (${quality.name}):`, err);
          reject(err);
        })
        .save(outputPath);
    });
  }

  // Generate HLS playlist with multiple qualities
  async generateHLS(inputPath, videoId) {
    const hlsDir = path.join(this.outputDir, videoId, "hls");
    await fs.mkdir(hlsDir, { recursive: true });

    const masterPlaylist = path.join(hlsDir, "master.m3u8");
    const variantPlaylists = [];

    // Generate HLS for each quality
    for (const quality of this.qualities) {
      const playlistName = `${quality.name}.m3u8`;
      const segmentPattern = `${quality.name}_%03d.ts`;

      await new Promise((resolve, reject) => {
        ffmpeg(inputPath)
          .videoCodec("libx264")
          .audioCodec("aac")
          .size(`${quality.width}x${quality.height}`)
          .videoBitrate(quality.bitrate)
          .audioBitrate(quality.audioBitrate)
          .outputOptions([
            "-preset fast",
            "-g 48",
            "-sc_threshold 0",
            "-hls_time 6",
            "-hls_list_size 0",
            "-hls_segment_filename",
            path.join(hlsDir, segmentPattern),
            "-f hls",
          ])
          .output(path.join(hlsDir, playlistName))
          .on("end", () => {
            variantPlaylists.push({
              quality: quality.name,
              playlist: playlistName,
              bandwidth: parseInt(quality.bitrate) * 1000,
              resolution: `${quality.width}x${quality.height}`,
            });
            resolve();
          })
          .on("error", reject)
          .run();
      });
    }

    // Create master playlist
    let masterContent = "#EXTM3U\n#EXT-X-VERSION:3\n\n";

    for (const variant of variantPlaylists) {
      masterContent += `#EXT-X-STREAM-INF:BANDWIDTH=${variant.bandwidth},RESOLUTION=${variant.resolution}\n`;
      masterContent += `${variant.playlist}\n`;
    }

    await fs.writeFile(masterPlaylist, masterContent);

    return masterPlaylist;
  }

  // Extract audio for caption generation
  async extractAudio(videoPath, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .noVideo()
        .audioCodec("pcm_s16le")
        .audioFrequency(16000)
        .audioChannels(1)
        .format("wav")
        .on("end", () => {
          logger.info("Audio extracted successfully");
          resolve(outputPath);
        })
        .on("error", (err) => {
          logger.error("Audio extraction error:", err);
          reject(err);
        })
        .save(outputPath);
    });
  }

  // Main processing function
  async processVideo(inputPath, videoId, onProgress) {
    try {
      const results = {
        metadata: null,
        thumbnails: [],
        previewGif: null,
        formats: [],
        hls: null,
      };

      // Step 1: Get metadata (5% progress)
      logger.info(`Processing video ${videoId}: Getting metadata`);
      results.metadata = await this.getVideoMetadata(inputPath);
      if (onProgress) onProgress(5);

      const videoInfo = this.extractVideoInfo(results.metadata);

      // Step 2: Generate thumbnails (10% progress)
      logger.info(`Processing video ${videoId}: Generating thumbnails`);
      results.thumbnails = await this.generateThumbnails(inputPath, videoId);
      if (onProgress) onProgress(10);

      // Step 3: Generate preview GIF (15% progress)
      logger.info(`Processing video ${videoId}: Generating preview GIF`);
      const gifPath = path.join(this.outputDir, videoId, "preview.gif");
      results.previewGif = await this.generatePreviewGif(inputPath, gifPath);
      if (onProgress) onProgress(15);

      // Step 4: Transcode to multiple qualities (15% - 70%)
      const transcodeProgressRange = 55; // 70 - 15
      const progressPerQuality = transcodeProgressRange / this.qualities.length;

      for (let i = 0; i < this.qualities.length; i++) {
        const quality = this.qualities[i];
        logger.info(
          `Processing video ${videoId}: Transcoding to ${quality.name}`
        );

        const result = await this.transcodeVideo(
          inputPath,
          quality,
          videoId,
          (percent) => {
            const baseProgress = 15 + progressPerQuality * i;
            const currentProgress =
              baseProgress + (percent * progressPerQuality) / 100;
            if (onProgress) onProgress(Math.round(currentProgress));
          }
        );

        results.formats.push(result);
      }

      // Step 5: Generate HLS playlist (70% - 85%)
      logger.info(`Processing video ${videoId}: Generating HLS`);
      results.hls = await this.generateHLS(inputPath, videoId);
      if (onProgress) onProgress(85);

      // Step 6: Extract audio for captions (85% - 90%)
      logger.info(`Processing video ${videoId}: Extracting audio`);
      const audioPath = path.join(this.outputDir, videoId, "audio.wav");
      results.audioPath = await this.extractAudio(inputPath, audioPath);
      if (onProgress) onProgress(90);

      return results;
    } catch (error) {
      logger.error("Video processing error:", error);
      throw error;
    }
  }

  // Trim video to create clip
  async trimVideo(inputPath, startTime, endTime, outputPath) {
    const duration = endTime - startTime;

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .setDuration(duration)
        .videoCodec("libx264")
        .audioCodec("aac")
        .outputOptions(["-preset fast", "-crf 23", "-movflags +faststart"])
        .on("end", async () => {
          const stats = await fs.stat(outputPath);
          resolve({
            path: outputPath,
            duration,
            size: stats.size,
          });
        })
        .on("error", reject)
        .save(outputPath);
    });
  }

  // Clean up processing files
  async cleanup(videoId) {
    try {
      const videoDir = path.join(this.outputDir, videoId);
      await fs.rm(videoDir, { recursive: true, force: true });
      logger.info(`Cleaned up processing files for video ${videoId}`);
    } catch (error) {
      logger.error("Cleanup error:", error);
    }
  }
}

module.exports = new TranscodingService();
