const socketIO = require("socket.io");
const jwt = require("jsonwebtoken");
const logger = require("./logger");

let io;

const initializeSocket = (server) => {
  io = socketIO(server, {
    cors: {
      origin: process.env.APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication error"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });

  // Connection handler
  io.on("connection", (socket) => {
    logger.info(`Client connected: ${socket.id}, User: ${socket.userId}`);

    // Join user-specific room
    socket.join(`user:${socket.userId}`);

    // Handle disconnection
    socket.on("disconnect", () => {
      logger.info(`Client disconnected: ${socket.id}`);
    });

    // Handle errors
    socket.on("error", (error) => {
      logger.error("Socket error:", error);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
};

// Emit event to specific user
const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
};

// Emit processing progress
const emitProcessingProgress = (userId, videoId, progress) => {
  emitToUser(userId, "processing:progress", {
    videoId,
    progress: Math.round(progress),
    timestamp: Date.now(),
  });
};

// Emit processing complete
const emitProcessingComplete = (userId, videoId, video) => {
  emitToUser(userId, "processing:complete", {
    videoId,
    video,
    timestamp: Date.now(),
  });
};

// Emit processing error
const emitProcessingError = (userId, videoId, error) => {
  emitToUser(userId, "processing:error", {
    videoId,
    error: error.message,
    timestamp: Date.now(),
  });
};

module.exports = {
  initializeSocket,
  getIO,
  emitToUser,
  emitProcessingProgress,
  emitProcessingComplete,
  emitProcessingError,
};
