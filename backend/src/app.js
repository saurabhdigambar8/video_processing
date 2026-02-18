const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const path = require("path");
const logger = require("./config/logger");
const { errorHandler, notFound } = require("./middleware/error.middleware");
const { apiLimiter } = require("./middleware/rateLimit.middleware");

// Import routes
const authRoutes = require("./routes/auth.routes");
const videoRoutes = require("./routes/video.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const clipRoutes = require("./routes/clip.routes");

const app = express();

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  })
);

// CORS configuration
app.use(
  cors({
    origin: process.env.APP_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(
    morgan("combined", {
      stream: {
        write: (message) => logger.info(message.trim()),
      },
    })
  );
}

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/videos", apiLimiter, videoRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/clips", clipRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

// Serve static files in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../../frontend/dist")));

  app.get("*", (req, res) => {
    console.log("Serving frontend for route:", req.url);
    res.sendFile(path.join(__dirname, "../../frontend/dist/index.html"));
  });
}

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
