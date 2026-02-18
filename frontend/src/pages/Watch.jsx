import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Eye, ThumbsUp, Share2, Calendar } from "lucide-react";
import api from "../services/api";
import { VideoPlayer } from "../components/video/VideoPlayer";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import { v4 as uuidv4 } from "uuid";

export const Watch = () => {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyticsId, setAnalyticsId] = useState(null);
  const [sessionId] = useState(() => uuidv4());
  const [watchStartTime] = useState(Date.now());

  useEffect(() => {
    fetchVideo();
    trackView();

    return () => {
      handleViewEnd();
    };
  }, [id]);

  const fetchVideo = async () => {
    try {
      const response = await api.get(`/videos/${id}`);
      setVideo(response.data.data.video);
    } catch (error) {
      toast.error("Failed to load video");
    } finally {
      setLoading(false);
    }
  };

  const trackView = async () => {
    try {
      const response = await api.post("/analytics/track-view", {
        videoId: id,
        sessionId,
      });
      setAnalyticsId(response.data.data.analyticsId);
    } catch (error) {
      console.error("Failed to track view");
    }
  };

  const handleTimeUpdate = async (data) => {
    if (analyticsId && data.currentTime % 10 < 0.5) {
      // Track every 10 seconds
      try {
        await api.post("/analytics/track-progress", {
          analyticsId,
          watchDuration: Math.floor(data.currentTime),
          completionPercentage: data.percentage,
          timestamp: data.currentTime,
        });
      } catch (error) {
        console.error("Failed to track progress");
      }
    }
  };

  const handleViewEnd = async () => {
    if (analyticsId) {
      const watchDuration = Math.floor((Date.now() - watchStartTime) / 1000);
      try {
        await api.post("/analytics/complete-view", {
          analyticsId,
          videoId: id,
          watchDuration,
          completionPercentage: 100,
        });
      } catch (error) {
        console.error("Failed to complete view");
      }
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    } catch (error) {
      toast.error("Failed to copy link");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Video not found
          </h2>
          <p className="text-gray-600">
            The video you're looking for doesn't exist
          </p>
        </div>
      </div>
    );
  }

  const videoSrc = video.hlsPlaylist || video.formats?.[0]?.url;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Video Player */}
        <div className="bg-black rounded-xl overflow-hidden mb-6">
          <VideoPlayer
            src={videoSrc}
            poster={video.thumbnail}
            captions={video.captions}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleViewEnd}
          />
        </div>

        {/* Video Info */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
            {video.title}
          </h1>

          {/* Stats and Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center space-x-6 text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <Eye className="h-5 w-5" />
                <span>{video.views} views</span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5" />
                <span>
                  {formatDistanceToNow(new Date(video.createdAt), {
                    addSuffix: true,
                  })}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                <ThumbsUp className="h-5 w-5" />
                <span>{video.likes}</span>
              </button>
              <button
                onClick={handleShare}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <Share2 className="h-5 w-5" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Description */}
          {video.description && (
            <div className="border-t pt-4">
              <p className="text-gray-700 whitespace-pre-wrap">
                {video.description}
              </p>
            </div>
          )}

          {/* Tags */}
          {video.tags && video.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {video.tags.map((tag, index) => (
                <span
                  key={index}
                  className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
        {/* Owner Info */}
        {video.userId && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 bg-primary-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {video.userId.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  {video.userId.name}
                </h3>
                <p className="text-sm text-gray-600">{video.userId.email}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
