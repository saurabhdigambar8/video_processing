const mongoose = require("mongoose");

const analyticsSchema = new mongoose.Schema(
  {
    videoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Video",
      required: true,
      index: true,
    },

    // Session info
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // View details
    watchDuration: {
      type: Number,
      default: 0,
    },
    completionPercentage: {
      type: Number,
      default: 0,
    },

    // Retention data
    retentionPoints: [
      {
        timestamp: Number,
        percentage: Number,
      },
    ],

    // Quality metrics
    qualityChanges: [
      {
        timestamp: Number,
        from: String,
        to: String,
      },
    ],
    bufferingEvents: [
      {
        timestamp: Number,
        duration: Number,
      },
    ],

    // Geographic data
    country: String,
    city: String,
    region: String,
    timezone: String,
    coordinates: {
      lat: Number,
      lng: Number,
    },

    // Device info
    device: {
      type: String,
      browser: String,
      os: String,
      screenResolution: String,
      isMobile: Boolean,
    },

    // Traffic source
    referrer: String,
    source: {
      type: String,
      enum: ["direct", "search", "social", "email", "other"],
    },

    // Engagement
    liked: {
      type: Boolean,
      default: false,
    },
    shared: {
      type: Boolean,
      default: false,
    },
    captionsUsed: {
      type: Boolean,
      default: false,
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes
analyticsSchema.index({ videoId: 1, timestamp: -1 });
analyticsSchema.index({ videoId: 1, country: 1 });
analyticsSchema.index({ userId: 1, timestamp: -1 });
analyticsSchema.index({ sessionId: 1, videoId: 1 });

module.exports = mongoose.model("Analytics", analyticsSchema);
