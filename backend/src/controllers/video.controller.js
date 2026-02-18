const Video = require('../models/Video');
const User = require('../models/User');
const uploadService = require('../services/upload.service');
const { addVideoJob } = require('../workers/video.worker');
const logger = require('../config/logger');
const mongoose = require('mongoose');

class VideoController {
  // Initiate upload
  async initiateUpload(req, res) {
    try {
      const { filename, filesize, title, description } = req.body;
      const userId = req.user.id;

      // Check user storage limit
      const user = await User.findById(userId);
      if (user.storageUsed + filesize > user.storageLimit) {
        return res.status(400).json({
          success: false,
          message: 'Storage limit exceeded'
        });
      }

      // Initiate upload
      const uploadInfo = await uploadService.initiateUpload(
        userId,
        filename,
        filesize
      );

      // Create video document
      const video = await Video.create({
        userId,
        title: title || filename,
        description: description || '',
        originalFile: {
          filename,
          size: filesize
        },
        status: 'uploading'
      });

      logger.info(`Upload initiated for video ${video._id}`);

      res.json({
        success: true,
        data: {
          videoId: video._id,
          ...uploadInfo
        }
      });
    } catch (error) {
      logger.error('Initiate upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to initiate upload',
        error: error.message
      });
    }
  }

  // Upload chunk
  async uploadChunk(req, res) {
    try {
      const { uploadId, chunkIndex, totalChunks } = req.body;

      const result = await uploadService.handleChunkUpload(
        uploadId,
        parseInt(chunkIndex),
        parseInt(totalChunks)
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Upload chunk error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload chunk',
        error: error.message
      });
    }
  }

  // Complete upload
  async completeUpload(req, res) {
    try {
      const { videoId, uploadId, filename, totalChunks } = req.body;
      const userId = req.user.id;

      // Verify video belongs to user
      const video = await Video.findOne({ _id: videoId, userId });
      if (!video) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      // Merge chunks
      const { path: filePath, size } = await uploadService.mergeChunks(
        uploadId,
        filename,
        parseInt(totalChunks)
      );

      // Update video document
      await Video.findByIdAndUpdate(videoId, {
        status: 'processing',
        'originalFile.s3Key': filePath,
        'originalFile.size': size
      });

      // Update user storage
      await User.findByIdAndUpdate(userId, {
        $inc: { storageUsed: size }
      });

      // Add to processing queue
      await addVideoJob(videoId, filePath, userId);

      logger.info(`Upload completed for video ${videoId}, processing started`);

      res.json({
        success: true,
        message: 'Upload complete, processing started',
        data: { videoId }
      });
    } catch (error) {
      logger.error('Complete upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to complete upload',
        error: error.message
      });
    }
  }

  // Get uploaded chunks (for resume)
  async getUploadedChunks(req, res) {
    try {
      const { uploadId, totalChunks } = req.query;

      const uploaded = await uploadService.getUploadedChunks(
        uploadId,
        parseInt(totalChunks)
      );

      res.json({
        success: true,
        data: { uploaded }
      });
    } catch (error) {
      logger.error('Get uploaded chunks error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get uploaded chunks',
        error: error.message
      });
    }
  }

  // Get video details
  async getVideo(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const video = await Video.findOne({
        _id: id,
        isDeleted: false
      }).populate('userId', 'name email avatar');

      if (!video) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      // Check if user has access to private video
      if (video.visibility === 'private' && video.userId._id.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      res.json({
        success: true,
        data: { video }
      });
    } catch (error) {
      logger.error('Get video error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get video',
        error: error.message
      });
    }
  }

  // Get user videos
  async getUserVideos(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10, status, visibility, search } = req.query;

      const query = { userId, isDeleted: false };
      
      if (status) query.status = status;
      if (visibility) query.visibility = visibility;
      if (search) {
        query.$text = { $search: search };
      }

      const videos = await Video.find(query)
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .select('-transcript -transcriptTimestamps');

      const count = await Video.countDocuments(query);

      res.json({
        success: true,
        data: {
          videos,
          totalPages: Math.ceil(count / limit),
          currentPage: parseInt(page),
          total: count
        }
      });
    } catch (error) {
      logger.error('Get user videos error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get videos',
        error: error.message
      });
    }
  }

  // Get public videos
  async getPublicVideos(req, res) {
    try {
      const { page = 1, limit = 12, category, search } = req.query;

      const query = {
        status: 'ready',
        visibility: 'public',
        isDeleted: false
      };

      if (category) query.category = category;
      if (search) {
        query.$text = { $search: search };
      }

      const videos = await Video.find(query)
        .populate('userId', 'name avatar')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .select('-transcript -transcriptTimestamps');

      const count = await Video.countDocuments(query);

      res.json({
        success: true,
        data: {
          videos,
          totalPages: Math.ceil(count / limit),
          currentPage: parseInt(page),
          total: count
        }
      });
    } catch (error) {
      logger.error('Get public videos error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get videos',
        error: error.message
      });
    }
  }

  // Update video
  async updateVideo(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const { title, description, visibility, tags, category } = req.body;

      const video = await Video.findOneAndUpdate(
        { _id: id, userId },
        {
          title,
          description,
          visibility,
          tags,
          category
        },
        { new: true, runValidators: true }
      );

      if (!video) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      logger.info(`Video ${id} updated`);

      res.json({
        success: true,
        message: 'Video updated successfully',
        data: { video }
      });
    } catch (error) {
      logger.error('Update video error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update video',
        error: error.message
      });
    }
  }

  // Delete video
  async deleteVideo(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const video = await Video.findOne({ _id: id, userId });

      if (!video) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      // Soft delete
      video.isDeleted = true;
      await video.save();

      // Update user storage
      await User.findByIdAndUpdate(userId, {
        $inc: { storageUsed: -video.originalFile.size }
      });

      // TODO: Delete files from storage in background job

      logger.info(`Video ${id} deleted`);

      res.json({
        success: true,
        message: 'Video deleted successfully'
      });
    } catch (error) {
      logger.error('Delete video error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete video',
        error: error.message
      });
    }
  }

  // Search transcript
  async searchTranscript(req, res) {
    try {
      const { q, videoId } = req.query;

      if (!q) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      const query = {
        hasTranscript: true,
        isDeleted: false,
        $text: { $search: q }
      };

      if (videoId) {
        query._id = videoId;
      }

      const videos = await Video.find(query)
        .select('title thumbnail transcriptTimestamps userId createdAt')
        .populate('userId', 'name')
        .limit(20);

      // Search within timestamps
      const results = [];
      for (const video of videos) {
        const matches = video.transcriptTimestamps.filter(segment =>
          segment.text.toLowerCase().includes(q.toLowerCase())
        );

        if (matches.length > 0) {
          results.push({
            video: {
              id: video._id,
              title: video.title,
              thumbnail: video.thumbnail,
              owner: video.userId
            },
            matches: matches.slice(0, 5).map(m => ({
              start: m.start,
              end: m
              .end,
text: m.text
}))
});
}
}
  res.json({
    success: true,
    data: { results, total: results.length }
  });
} catch (error) {
  logger.error('Search transcript error:', error);
  res.status(500).json({
    success: false,
    message: 'Failed to search transcript',
    error: error.message
  });
}
}
}
module.exports = new VideoController();
