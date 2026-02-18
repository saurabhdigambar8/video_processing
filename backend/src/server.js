require("dotenv").config();
const http = require("http");
const app = require("./app");
const connectDB = require("./config/database");
const { initializeSocket } = require("./config/socket");
const logger = require("./config/logger");
const cron = require("node-cron");
const uploadService = require("./services/upload.service");

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
initializeSocket(server);

// Connect to database
connectDB();

// Cleanup old uploads every day at 2 AM
cron.schedule("0 2 * * *", async () => {
  logger.info("Running upload cleanup task");
  await uploadService.cleanupOldUploads(24);
});

// Start server
server.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  logger.info(`Worker processes should be started separately`);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Promise Rejection:", err);
  server.close(() => process.exit(1));
});

// Handle SIGTERM
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, closing server gracefully");
  server.close(() => {
    logger.info("Process terminated");
    process.exit(0);
  });
});
