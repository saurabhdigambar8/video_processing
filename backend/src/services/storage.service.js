const AWS = require("aws-sdk");
const fs = require("fs").promises;
const path = require("path");
const logger = require("../config/logger");

class StorageService {
  constructor() {
    this.storageType = process.env.STORAGE_TYPE || "s3";
    this.initializeStorage();
  }

  initializeStorage() {
    if (this.storageType === "s3") {
      this.s3 = new AWS.S3({
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        region: process.env.AWS_REGION,
      });
      this.bucket = process.env.AWS_S3_BUCKET;
    } else if (this.storageType === "minio") {
      this.s3 = new AWS.S3({
        endpoint: `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`,
        accessKeyId: process.env.MINIO_ACCESS_KEY,
        secretAccessKey: process.env.MINIO_SECRET_KEY,
        s3ForcePathStyle: true,
        signatureVersion: "v4",
      });
      this.bucket = process.env.MINIO_BUCKET;
    }
  }

  // Upload file to storage
  async uploadFile(filePath, key, contentType = "video/mp4") {
    try {
      const fileContent = await fs.readFile(filePath);

      const params = {
        Bucket: this.bucket,
        Key: key,
        Body: fileContent,
        ContentType: contentType,
        ACL: "public-read",
      };

      const result = await this.s3.upload(params).promise();
      logger.info(`File uploaded successfully: ${key}`);

      return result.Location;
    } catch (error) {
      logger.error("Upload error:", error);
      throw error;
    }
  }

  // Upload buffer to storage
  async uploadBuffer(buffer, key, contentType) {
    try {
      const params = {
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        ACL: "public-read",
      };

      const result = await this.s3.upload(params).promise();
      return result.Location;
    } catch (error) {
      logger.error("Buffer upload error:", error);
      throw error;
    }
  }

  // Download file from storage
  async downloadFile(key, destinationPath) {
    try {
      const params = {
        Bucket: this.bucket,
        Key: key,
      };

      const data = await this.s3.getObject(params).promise();
      await fs.writeFile(destinationPath, data.Body);

      return destinationPath;
    } catch (error) {
      logger.error("Download error:", error);
      throw error;
    }
  }

  // Get signed URL for private files
  async getSignedUrl(key, expiresIn = 3600) {
    try {
      const params = {
        Bucket: this.bucket,
        Key: key,
        Expires: expiresIn,
      };

      return this.s3.getSignedUrl("getObject", params);
    } catch (error) {
      logger.error("Signed URL error:", error);
      throw error;
    }
  }

  // Delete file from storage
  async deleteFile(key) {
    try {
      const params = {
        Bucket: this.bucket,
        Key: key,
      };

      await this.s3.deleteObject(params).promise();
      logger.info(`File deleted: ${key}`);
    } catch (error) {
      logger.error("Delete error:", error);
      throw error;
    }
  }

  // Delete multiple files
  async deleteFiles(keys) {
    try {
      const params = {
        Bucket: this.bucket,
        Delete: {
          Objects: keys.map((key) => ({ Key: key })),
        },
      };

      await this.s3.deleteObjects(params).promise();
      logger.info(`${keys.length} files deleted`);
    } catch (error) {
      logger.error("Bulk delete error:", error);
      throw error;
    }
  }

  // Upload processed video files
  async uploadProcessedVideo(videoId, results) {
    try {
      const uploads = {
        thumbnail: null,
        formats: [],
        hls: null,
      };

      // Upload thumbnail
      if (results.thumbnail) {
        uploads.thumbnail = await this.uploadFile(
          results.thumbnail,
          `videos/${videoId}/thumbnail.jpg`,
          "image/jpeg"
        );
      }

      // Upload preview GIF
      if (results.previewGif) {
        uploads.previewGif = await this.uploadFile(
          results.previewGif,
          `videos/${videoId}/preview.gif`,
          "image/gif"
        );
      }

      // Upload transcoded formats
      for (const format of results.formats) {
        const url = await this.uploadFile(
          format.path,
          `videos/${videoId}/${format.quality}.mp4`,
          "video/mp4"
        );
        uploads.formats.push({
          quality: format.quality,
          url,
          s3Key: `videos/${videoId}/${format.quality}.mp4`,
          size: format.size,
          bitrate: format.bitrate,
        });
      }

      // Upload HLS files
      if (results.hls) {
        const hlsDir = path.dirname(results.hls);
        const files = await fs.readdir(hlsDir);

        for (const file of files) {
          const filePath = path.join(hlsDir, file);
          const contentType = file.endsWith(".m3u8")
            ? "application/vnd.apple.mpegurl"
            : "video/MP2T";

          await this.uploadFile(
            filePath,
            `videos/${videoId}/hls/${file}`,
            contentType
          );
        }

        uploads.hls = `videos/${videoId}/hls/master.m3u8`;
      }

      return uploads;
    } catch (error) {
      logger.error("Processed video upload error:", error);
      throw error;
    }
  }

  // Get public URL
  getPublicUrl(key) {
    if (process.env.CDN_URL) {
      return `${process.env.CDN_URL}/${key}`;
    }
    return `https://${this.bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
  }
}

module.exports = new StorageService();
