require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../src/models/User");
const Video = require("../src/models/Video");
const logger = require("../src/config/logger");

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info("Database connected");

    // Clear existing demo data
    await User.deleteOne({ email: "demo@videoplatform.com" });
    await Video.deleteMany({ title: /Demo Video/ });

    // Create demo user
    const demoUser = await User.create({
      name: "Demo User",
      email: "demo@videoplatform.com",
      password: "demo123456",
      role: "demo",
      isEmailVerified: true,
      storageUsed: 500000000, // 500MB
    });

    logger.info("Demo user created: demo@videoplatform.com / demo123456");

    // Create sample videos
    const sampleVideos = [
      {
        title: "Demo Video 1 - Product Introduction",
        description: "This is a sample video showcasing our product features",
        userId: demoUser._id,
        status: "ready",
        visibility: "public",
        thumbnail:
          "https://via.placeholder.com/640x360/4F46E5/FFFFFF?text=Demo+Video+1",
        formats: [
          {
            quality: "720p",
            url: "https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4",
            size: 1048576,
            bitrate: "2500k",
          },
        ],
        metadata: {
          duration: 120,
          codec: "h264",
          framerate: 30,
          aspectRatio: "16:9",
        },
        views: 1523,
        likes: 89,
        shares: 23,
        tags: ["demo", "product", "introduction"],
        transcript: "This is a sample transcript for the demo video.",
        hasTranscript: true,
      },
      {
        title: "Demo Video 2 - Tutorial",
        description: "Step-by-step tutorial on using our platform",
        userId: demoUser._id,
        status: "ready",
        visibility: "public",
        thumbnail:
          "https://via.placeholder.com/640x360/7C3AED/FFFFFF?text=Demo+Video+2",
        formats: [
          {
            quality: "720p",
            url: "https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4",
            size: 1048576,
            bitrate: "2500k",
          },
        ],
        metadata: {
          duration: 180,
          codec: "h264",
          framerate: 30,
          aspectRatio: "16:9",
        },
        views: 2456,
        likes: 145,
        shares: 67,
        tags: ["demo", "tutorial", "howto"],
      },
      {
        title: "Demo Video 3 - Customer Testimonial",
        description: "Hear what our customers have to say",
        userId: demoUser._id,
        status: "ready",
        visibility: "public",
        thumbnail:
          "https://via.placeholder.com/640x360/EC4899/FFFFFF?text=Demo+Video+3",
        formats: [
          {
            quality: "720p",
            url: "https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4",
            size: 1048576,
            bitrate: "2500k",
          },
        ],
        metadata: {
          duration: 90,
          codec: "h264",
          framerate: 30,
          aspectRatio: "16:9",
        },
        views: 987,
        likes: 56,
        shares: 12,
        tags: ["demo", "testimonial", "customer"],
      },
      {
        title: "Demo Video 4 - Behind the Scenes",
        description: "A look behind the scenes of our operations",
        userId: demoUser._id,
        status: "ready",
        visibility: "public",
        thumbnail:
          "https://via.placeholder.com/640x360/10B981/FFFFFF?text=Demo+Video+4",
        formats: [
          {
            quality: "720p",
            url: "https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4",
            size: 1048576,
            bitrate: "2500k",
          },
        ],
        metadata: {
          duration: 150,
          codec: "h264",
          framerate: 30,
          aspectRatio: "16:9",
        },
        views: 1234,
        likes: 78,
        shares: 34,
        tags: ["demo", "bts", "company"],
      },
      {
        title: "Demo Video 5 - Q&A Session",
        description: "Frequently asked questions answered",
        userId: demoUser._id,
        status: "ready",
        visibility: "public",
        thumbnail:
          "https://via.placeholder.com/640x360/F59E0B/FFFFFF?text=Demo+Video+5",
        formats: [
          {
            quality: "720p",
            url: "https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4",
            size: 1048576,
            bitrate: "2500k",
          },
        ],
        metadata: {
          duration: 200,
          codec: "h264",
          framerate: 30,
          aspectRatio: "16:9",
        },
        views: 3421,
        likes: 198,
        shares: 89,
        tags: ["demo", "qa", "questions"],
      },
    ];

    await Video.insertMany(sampleVideos);
    logger.info(`${sampleVideos.length} sample videos created`);

    logger.info("Demo data seeded successfully!");
    process.exit(0);
  } catch (error) {
    logger.error("Seeding error:", error);
    process.exit(1);
  }
};

// seedData();
