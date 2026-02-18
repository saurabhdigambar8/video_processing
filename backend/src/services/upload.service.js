const multer = require("multer");
const path = require("path");
const fs = require("fs").promises;
const { v4: uuidv4 } = require("uuid");
const logger = require("../config/logger");

class UploadService {
  constructor() {
    this.uploadDir = path.join(__dirname, "../../uploads");
    this.chunksDir = path.join(this.uploadDir, "chunks");
    this.tempDir = path.join(this.uploadDir, "temp");
    this.initializeDirectories();
  }

  async initializeDirectories() {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(this.chunksDir, { recursive: true });
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      logger.error("Directory initialization error:", error);
    }
  }

  // Multer configuration for chunk uploads
  getMulterConfig() {
    const storage = multer.diskStorage({
      destination: async (req, file, cb) => {
        const uploadId = req.body.uploadId || uuidv4();
        const chunkDir = path.join(this.chunksDir, uploadId);

        try {
          await fs.mkdir(chunkDir, { recursive: true });
          cb(null, chunkDir);
        } catch (error) {
          cb(error);
        }
      },
      filename: (req, file, cb) => {
        const chunkIndex = req.body.chunkIndex || 0;
        cb(null, `chunk-${String(chunkIndex).padStart(5, "0")}`);
      },
    });

    return multer({
      storage,
      limits: {
        fileSize: parseInt(process.env.CHUNK_SIZE) || 5242880, // 5MB default
      },
      fileFilter: (req, file, cb) => {
        const allowedMimes = [
          "video/mp4",
          "video/mpeg",
          "video/quicktime",
          "video/x-msvideo",
          "video/x-matroska",
          "video/webm",
        ];

        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error("Invalid file type. Only video files allowed."));
        }
      },
    });
  }

  // Handle chunk upload
  async handleChunkUpload(uploadId, chunkIndex, totalChunks) {
    const chunkDir = path.join(this.chunksDir, uploadId);
    const chunkPath = path.join(
      chunkDir,
      `chunk-${String(chunkIndex).padStart(5, "0")}`
    );

    // Verify chunk exists
    try {
      await fs.access(chunkPath);
      return {
        uploadId,
        chunkIndex: parseInt(chunkIndex),
        totalChunks: parseInt(totalChunks),
        status: "chunk_received",
        received: parseInt(chunkIndex) + 1,
      };
    } catch (error) {
      throw new Error("Chunk not saved properly");
    }
  }

  // Merge chunks into final file
  async mergeChunks(uploadId, filename, totalChunks) {
    const chunkDir = path.join(this.chunksDir, uploadId);
    const finalPath = path.join(this.uploadDir, `${uploadId}-${filename}`);

    try {
      const writeStream = require("fs").createWriteStream(finalPath);

      for (let i = 0; i < totalChunks; i++) {
        const chunkPath = path.join(
          chunkDir,
          `chunk-${String(i).padStart(5, "0")}`
        );

        // Check if chunk exists
        try {
          await fs.access(chunkPath);
        } catch (error) {
          throw new Error(`Missing chunk ${i}`);
        }

        const chunkBuffer = await fs.readFile(chunkPath);
        writeStream.write(chunkBuffer);

        // Delete chunk after writing
        await fs.unlink(chunkPath);
      }

      writeStream.end();

      await new Promise((resolve, reject) => {
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
      });

      // Remove chunk directory
      await fs.rmdir(chunkDir);

      // Get file stats
      const stats = await fs.stat(finalPath);

      logger.info(
        `File merged successfully: ${finalPath} (${stats.size} bytes)`
      );

      return {
        path: finalPath,
        size: stats.size,
      };
    } catch (error) {
      logger.error("Merge chunks error:", error);
      throw error;
    }
  }

  // Initiate resumable upload
  async initiateUpload(userId, filename, filesize) {
    const uploadId = uuidv4();
    const chunkSize = parseInt(process.env.CHUNK_SIZE) || 5242880;
    const totalChunks = Math.ceil(filesize / chunkSize);

    return {
      uploadId,
      chunkSize,
      totalChunks,
    };
  }

  // Check which chunks are already uploaded (for resume)
  async getUploadedChunks(uploadId, totalChunks) {
    const chunkDir = path.join(this.chunksDir, uploadId);
    const uploaded = [];

    try {
      for (let i = 0; i < totalChunks; i++) {
        const chunkPath = path.join(
          chunkDir,
          `chunk-${String(i).padStart(5, "0")}`
        );
        try {
          await fs.access(chunkPath);
          uploaded.push(i);
        } catch (error) {
          // Chunk doesn't exist
        }
      }
    } catch (error) {
      logger.error("Get uploaded chunks error:", error);
    }

    return uploaded;
  }

  // Clean up old uploads (call periodically)
  async cleanupOldUploads(olderThanHours = 24) {
    try {
      const now = Date.now();
      const maxAge = olderThanHours * 60 * 60 * 1000;

      const dirs = await fs.readdir(this.chunksDir);

      for (const dir of dirs) {
        const dirPath = path.join(this.chunksDir, dir);
        const stats = await fs.stat(dirPath);

        if (now - stats.mtimeMs > maxAge) {
          await fs.rm(dirPath, { recursive: true, force: true });
          logger.info(`Cleaned up old upload: ${dir}`);
        }
      }

      // Clean up merged files
      const files = await fs.readdir(this.uploadDir);
      for (const file of files) {
        if (!file.startsWith(".")) {
          const filePath = path.join(this.uploadDir, file);
          const stats = await fs.stat(filePath);

          if (stats.isFile() && now - stats.mtimeMs > maxAge) {
            await fs.unlink(filePath);
            logger.info(`Cleaned up old file: ${file}`);
          }
        }
      }
    } catch (error) {
      logger.error("Cleanup error:", error);
    }
  }
}

module.exports = new UploadService();
