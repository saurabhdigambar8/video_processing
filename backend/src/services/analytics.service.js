const Analytics = require('../models/Analytics');
const Video = require('../models/Video');
const geoip = require('geoip-lite');
const logger = require('../config/logger');

class AnalyticsService {
  // Track video view
  async trackView(videoId, sessionId, userId, req) {
    try {
      const ip = this.getClientIp(req);
      const geo = geoip.lookup(ip);
      const userAgent = req.headers['user-agent'] || '';

      const analytics = await Analytics.create({
        videoId,
        sessionId,
        userId,
        country: geo?.country,
        city: geo?.city,
        region: geo?.region,
        timezone: geo?.timezone,
        coordinates: geo ? { lat: geo.ll[0], lng: geo.ll[1] } : null,
        device: this.parseUserAgent(userAgent),
        referrer: req.headers.referer || req.headers.referrer,
        source: this.determineSource(req.headers.referer || req.headers.referrer)
      });

      // Increment view count
      await Video.findByIdAndUpdate(videoId, {
        $inc: { views: 1 }
      });

      logger.info(`View tracked for video ${videoId}`);
      return analytics;
    } catch (error) {
      logger.error('Track view error:', error);
      throw error;
    }
  }

  // Update watch progress
  async updateProgress(analyticsId, watchDuration, completionPercentage, retentionPoint) {
    try {
      const update = {
        watchDuration,
        completionPercentage
      };

      if (retentionPoint) {
        update.$push = {
          retentionPoints: retentionPoint
        };
      }

      await Analytics.findByIdAndUpdate(analyticsId, update);
    } catch (error) {
      logger.error('Update progress error:', error);
    }
  }

  // Update video average watch duration
  async updateVideoAverageWatchDuration(videoId) {
    try {
      const result = await Analytics.aggregate([
        { $match: { videoId: videoId } },
        {
          $group: {
            _id: null,
            avgDuration: { $avg: '$watchDuration' },
            totalWatchTime: { $sum: '$watchDuration' }
          }
        }
      ]);

      if (result.length > 0) {
        await Video.findByIdAndUpdate(videoId, {
          averageViewDuration: Math.round(result[0].avgDuration),
          watchTime: Math.round(result[0].totalWatchTime)
        });
      }
    } catch (error) {
      logger.error('Update average watch duration error:', error);
    }
  }

  // Get video analytics
  async getVideoAnalytics(videoId, period = '7d') {
    const startDate = this.getStartDate(period);

    try {
      const [
        totalViews,
        uniqueViews,
        avgWatchDuration,
        retentionData,
        geographicData,
        deviceData,
        trafficSources
      ] = await Promise.all([
        this.getTotalViews(videoId, startDate),
        this.getUniqueViews(videoId, startDate),
        this.getAverageWatchDuration(videoId, startDate),
        this.getRetentionData(videoId, startDate),
        this.getGeographicData(videoId, startDate),
        this.getDeviceData(videoId, startDate),
        this.getTrafficSources(videoId, startDate)
      ]);

      return {
        period,
        totalViews,
        uniqueViews,
        avgWatchDuration,
        retentionData,
        geographicData,
        deviceData,
        trafficSources
      };
    } catch (error) {
      logger.error('Get video analytics error:', error);
      throw error;
    }
  }

  // Get top videos
  async getTopVideos(userId, limit = 5, period = '7d') {
    const startDate = this.getStartDate(period);

    try {
      const videos = await Video.find({
        userId,
        status: 'ready',
        isDeleted: false
      })
        .sort({ views: -1 })
        .limit(limit)
        .select('title views thumbnail createdAt watchTime averageViewDuration metadata.duration')
        .lean();

      // Get period-specific views for each video
      for (const video of videos) {
        const periodViews = await Analytics.countDocuments({
          videoId: video._id,
          timestamp: { $gte: startDate }
        });
        video.periodViews = periodViews;
      }

      return videos;
    } catch (error) {
      logger.error('Get top videos error:', error);
      throw error;
    }
  }

  // Get dashboard summary
    async getDashboardSummary(userId, period = '7d') {
        const startDate = this.getStartDate(period);

        try {
            const [totalVideos, totalViews, totalWatchTime, topVideos] = await Promise.all([
                Video.countDocuments({ userId, status: 'ready', isDeleted: false }),
                this.getUserTotalViews(userId, startDate),
                this.getUserTotalWatchTime(userId, startDate),
                this.getTopVideos(userId, 5, period)
            ]);
            return {
                totalVideos,
                totalViews,
                totalWatchTime,
                avgWatchTime: totalViews > 0 ? Math.round(totalWatchTime / totalViews) : 0,
                topVideos
            };
        } catch (error) {
            logger.error('Get dashboard summary error:', error);
            throw error;
        }
    }

    // Helper methods
async getTotalViews(videoId, startDate) {
return await Analytics.countDocuments({
videoId,
timestamp: { $gte: startDate }
});
}
async getUniqueViews(videoId, startDate) {
const result = await Analytics.aggregate([
{
$match: {
videoId,
timestamp: { $gte: startDate }
}
},
{
$group: {
_id: '$sessionId'
}
},
{
$count: 'uniqueViews'
}
]);
return result[0]?.uniqueViews || 0;
}
async getAverageWatchDuration(videoId, startDate) {
    const result = await Analytics.aggregate([
      {
        $match: {
          videoId,
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
           avgDuration: { $avg: "$watchDuration" }
        }
      }
    ]);

return Math.round(result[0]?.avgDuration || 0);
}
async getRetentionData(videoId, startDate) {
const analytics = await Analytics.find({
videoId,
timestamp: { $gte: startDate }
}).select('retentionPoints').lean();
if (analytics.length === 0) return [];

// Aggregate retention across all views
const retentionMap = new Map();
let viewCount = 0;

analytics.forEach(record => {
  if (record.retentionPoints && record.retentionPoints.length > 0) {
    viewCount++;
    record.retentionPoints.forEach(point => {
      const key = Math.floor(point.timestamp / 10) * 10;
      const current = retentionMap.get(key) || 0;
      retentionMap.set(key, current + 1);
    });
  }
});

if (viewCount === 0) return [];

// Convert to percentage
const retentionData = Array.from(retentionMap.entries())
  .map(([timestamp, count]) => ({
    timestamp,
    percentage: Math.round((count / viewCount) * 100)
  }))
  .sort((a, b) => a.timestamp - b.timestamp);

return retentionData;
}
async getGeographicData(videoId, startDate) {
    return await Analytics.aggregate([
      {
        $match: {
          videoId,
          timestamp: { $gte: startDate },
          country: { $exists: true, $ne: null }
        }
      },
      {
        $group: {
          _id: '$country',
          views: { $sum: 1 },
          avgDuration: { $avg: "$watchDuration" }

        }
      },
      {
        $sort: { views: -1 }
      },
      {
        $limit: 10
      },
      {
        $project: {
          country: '$_id',
          views: 1,
          avgWatchDuration: { $round: ["$avgWatchDuration", 0] },
          _id: 0
        }
      }
    ]);
  }

async getDeviceData(videoId, startDate) {
return await Analytics.aggregate([
{
$match: {
videoId,
timestamp: { $gte: startDate }
}
},
{
$group: {
_id: '$device.type',
count: { $sum: 1 }
}
},
{
$project: {
device: '$_id',
count: 1,
_id: 0
}
}
]);
}
async getTrafficSources(videoId, startDate) {
return await Analytics.aggregate([
{
$match: {
videoId,
timestamp: { $gte: startDate }
}
},
{
$group: {
_id: '$source',
count: { $sum: 1 }
}
},
{
$project: {
source: '$_id',
count: 1,
_id: 0
}
}
]);
}
async getUserTotalViews(userId, startDate) {
const videos = await Video.find({ userId }).select('_id');
const videoIds = videos.map(v => v._id);
return await Analytics.countDocuments({
  videoId: { $in: videoIds },
  timestamp: { $gte: startDate }
});
}
async getUserTotalWatchTime(userId, startDate) {
const videos = await Video.find({ userId }).select('_id');
const videoIds = videos.map(v => v._id);
const result = await Analytics.aggregate([
  {
    $match: {
      videoId: { $in: videoIds },
      timestamp: { $gte: startDate }
    }
  },
  {
    $group: {
      _id: null,
      totalWatchTime: { $sum: '$watchDuration' }
    }
  }
]);

return result[0]?.totalWatchTime || 0;
}
getClientIp(req) {
return req.ip ||
req.headers['x-forwarded-for']?.split(',')[0] ||
req.connection.remoteAddress ||
'127.0.0.1';
}
parseUserAgent(userAgent) {
const isMobile = /mobile/i.test(userAgent);
return {
type: isMobile ? 'mobile' : 'desktop',
browser: this.extractBrowser(userAgent),
os: this.extractOS(userAgent),
isMobile
};
}
extractBrowser(ua) {
if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome';
if (ua.includes('Firefox')) return 'Firefox';
if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
if (ua.includes('Edg')) return 'Edge';
return 'Other';
}
extractOS(ua) {
if (ua.includes('Windows')) return 'Windows';
if (ua.includes('Mac')) return 'macOS';
if (ua.includes('Linux')) return 'Linux';
if (ua.includes('Android')) return 'Android';
if (ua.includes('iOS') || ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
return 'Other';
}
determineSource(referrer) {
if (!referrer) return 'direct';
if (referrer.includes('google')) return 'search';
if (referrer.includes('facebook') || referrer.includes('twitter') || referrer.includes('linkedin')) return 'social';
if (referrer.includes('mail')) return 'email';
return 'other';
}
getStartDate(period) {
const now = new Date();
switch (period) {
case '24h':
return new Date(now - 24 * 60 * 60 * 1000);
case '7d':
return new Date(now - 7 * 24 * 60 * 60 * 1000);
case '30d':
return new Date(now - 30 * 24 * 60 * 60 * 1000);
case '90d':
return new Date(now - 90 * 24 * 60 * 60 * 1000);
default:
return new Date(now - 7 * 24 * 60 * 60 * 1000);
}
}
}
module.exports = new AnalyticsService();