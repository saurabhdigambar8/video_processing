import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, TrendingUp, Eye, Clock, Video as VideoIcon } from "lucide-react";
import api from "../services/api";
import { VideoCard } from "../components/video/VideoCard";
import { useSocket } from "../contexts/SocketContext";
import toast from "react-hot-toast";

export const Dashboard = () => {
  const [videos, setVideos] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const { socket } = useSocket();

  useEffect(() => {
    fetchDashboard();
  }, [filter]);

  useEffect(() => {
    if (socket) {
      socket.on("processing:progress", handleProcessingUpdate);
      socket.on("processing:complete", handleProcessingComplete);

      return () => {
        socket.off("processing:progress", handleProcessingUpdate);
        socket.off("processing:complete", handleProcessingComplete);
      };
    }
  }, [socket]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const [videosRes, statsRes] = await Promise.all([
        api.get("/videos/user/videos", {
          params: { status: filter !== "all" ? filter : undefined },
        }),
        api.get("/analytics/dashboard"),
      ]);

      setVideos(videosRes.data.data.videos);
      setStats(statsRes.data.data);
    } catch (error) {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleProcessingUpdate = (data) => {
    setVideos((prev) =>
      prev.map((video) =>
        video._id === data.videoId
          ? { ...video, processingProgress: data.progress }
          : video
      )
    );
  };

  const handleProcessingComplete = (data) => {
    setVideos((prev) =>
      prev.map((video) =>
        video._id === data.videoId ? { ...video, ...data.video } : video
      )
    );
  };

  const formatWatchTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Manage your videos and view analytics
            </p>
          </div>
          <Link
            to="/upload"
            className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="h-5 w-5" />
            <span>Upload Video</span>
          </Link>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Videos</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {stats.totalVideos}
                  </p>
                </div>
                <div className="bg-primary-100 rounded-full p-3">
                  <VideoIcon className="h-6 w-6 text-primary-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Views</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {stats.totalViews}
                  </p>
                </div>
                <div className="bg-blue-100 rounded-full p-3">
                  <Eye className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Watch Time</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {formatWatchTime(stats.totalWatchTime)}
                  </p>
                </div>
                <div className="bg-green-100 rounded-full p-3">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Avg Watch Time</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {formatWatchTime(stats.avgWatchTime)}
                  </p>
                </div>
                <div className="bg-purple-100 rounded-full p-3">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex space-x-2">
            {["all", "ready", "processing", "uploading", "failed"].map(
              (status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === status
                      ? "bg-primary-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              )
            )}
          </div>
        </div>

        {/* Videos Grid */}
        {videos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((video) => (
              <VideoCard key={video._id} video={video} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <VideoIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No videos yet
            </h3>
            <p className="text-gray-600 mb-6">
              Upload your first video to get started
            </p>
            <Link
              to="/upload"
              className="inline-flex items-center space-x-2 bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors"
            >
              <Plus className="h-5 w-5" />
              <span>Upload Video</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
