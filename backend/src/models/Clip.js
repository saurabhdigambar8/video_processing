const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const clipSchema = new mongoose.Schema(
  {
    parentVideoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Video",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    // Trim points (in seconds)
    startTime: {
      type: Number,
      required: true,
      min: 0,
    },
    endTime: {
      type: Number,
      required: true,
      min: 0,
    },
    duration: {
      type: Number,
      required: true,
    },

    // Generated clip files
    url: String,
    s3Key: String,
    thumbnail: String,
    thumbnailS3Key: String,
    fileSize: Number,

    // Shareable
    shareToken: {
      type: String,
      unique: true,
      default: () => uuidv4(),
      index: true,
    },
    shareUrl: String,

    status: {
      type: String,
      enum: ["processing", "ready", "failed"],
      default: "processing",
    },
    errorMessage: String,

    // Analytics
    views: {
      type: Number,
      default: 0,
    },

    // Expiry
    expiresAt: {
      type: Date,
      index: true,
    },

    // Embed settings
    embedEnabled: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
clipSchema.index({ shareToken: 1 });
clipSchema.index({ parentVideoId: 1, createdAt: -1 });
clipSchema.index({ userId: 1, createdAt: -1 });
clipSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Generate share URL before saving
clipSchema.pre("save", function (next) {
  if (!this.shareUrl && this.shareToken) {
    this.shareUrl = `${process.env.APP_URL}/clip/${this.shareToken}`;
  }
  next();
});

module.exports = mongoose.model("Clip", clipSchema);
