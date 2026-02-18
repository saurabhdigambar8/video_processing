const mongoose = require("mongoose");

const videoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Original file info
    originalFile: {
      filename: String,
      size: Number,
      mimetype: String,
      duration: Number,
      resolution: String,
      s3Key: String,
    },

    // Processing status
    status: {
      type: String,
      enum: ["uploading", "processing", "ready", "failed"],
      default: "uploading",
      index: true,
    },
    processingProgress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    processingStage: {
      type: String,
      enum: ["upload", "transcode", "caption", "thumbnail", "complete"],
      default: "upload",
    },
    errorMessage: String,

    // Media files
    thumbnail: String,
    previewGif: String,
    poster: String,

    // Transcoded formats
    formats: [
      {
        quality: {
          type: String,
          enum: ["360p", "480p", "720p", "1080p", "1440p", "4k"],
        },
        url: String,
        s3Key: String,
        size: Number,
        bitrate: String,
        codec: String,
      },
    ],

    // HLS streaming
    hlsPlaylist: String,
    hlsMasterPlaylist: String,

    // Captions & Transcript
    captions: [
      {
        language: {
          type: String,
          default: "en",
        },
        url: String,
        s3Key: String,
        format: {
          type: String,
          enum: ["vtt", "srt"],
        },
      },
    ],
    transcript: String,
    transcriptTimestamps: [
      {
        start: Number,
        end: Number,
        text: String,
      },
    ],
    hasTranscript: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Metadata
    metadata: {
      codec: String,
      framerate: Number,
      aspectRatio: String,
      audioCodec: String,
      bitrate: Number,
      fileSize: Number,
    },

    // Analytics
    views: {
      type: Number,
      default: 0,
      index: true,
    },
    uniqueViews: {
      type: Number,
      default: 0,
    },
    watchTime: {
      type: Number,
      default: 0,
    },
    averageViewDuration: {
      type: Number,
      default: 0,
    },

    // Engagement
    likes: {
      type: Number,
      default: 0,
    },
    shares: {
      type: Number,
      default: 0,
    },

    // Privacy
    visibility: {
      type: String,
      enum: ["public", "unlisted", "private"],
      default: "public",
      index: true,
    },

    // Tags for search
    tags: [String],
    category: String,

    // Clips derived from this video
    clips: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Clip",
      },
    ],

    // Soft delete
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
videoSchema.index({ userId: 1, createdAt: -1 });
videoSchema.index({ status: 1, createdAt: -1 });
videoSchema.index({ views: -1 });
videoSchema.index({ tags: 1 });
videoSchema.index({ visibility: 1, status: 1 });
videoSchema.index({ title: "text", description: "text", tags: "text" });

// Virtuals
videoSchema.virtual("engagementRate").get(function () {
  if (this.views === 0) return 0;
  return (((this.likes + this.shares) / this.views) * 100).toFixed(2);
});

videoSchema.virtual("completionRate").get(function () {
  if (this.views === 0 || !this.metadata?.duration) return 0;
  const avgDuration = this.averageViewDuration || 0;
  return ((avgDuration / this.metadata.duration) * 100).toFixed(2);
});

videoSchema.virtual("durationFormatted").get(function () {
  if (!this.metadata?.duration) return "0:00";
  const duration = Math.floor(this.metadata.duration);
  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor((duration % 3600) / 60);
  const seconds = duration % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
});

module.exports = mongoose.model("Video", videoSchema);
