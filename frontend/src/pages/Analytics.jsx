import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  Eye,
  Clock,
  Globe,
  Monitor,
  Smartphone,
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

export const Analytics = () => {
  const [period, setPeriod] = useState("7d");
  const [dashboard, setDashboard] = useState(null);
  const [topVideos, setTopVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [videoAnalytics, setVideoAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  useEffect(() => {
    if (selectedVideo) {
      fetchVideoAnalytics(selectedVideo);
    }
  }, [selectedVideo, period]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [dashboardRes, topVideosRes] = await Promise.all([
        api.get(`/analytics/dashboard?period=${period}`),
        api.get(`/analytics/top-videos?period=${period}&limit=5`),
      ]);

      setDashboard(dashboardRes.data.data);
      setTopVideos(topVideosRes.data.data.videos);

      if (topVideosRes.data.data.videos.length > 0 && !selectedVideo) {
        setSelectedVideo(topVideosRes.data.data.videos[0]._id);
      }
    } catch (error) {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  const fetchVideoAnalytics = async (videoId) => {
    try {
      const response = await api.get(
        `/analytics/video/${videoId}?period=${period}`
      );
      setVideoAnalytics(response.data.data);
    } catch (error) {
      console.error("Failed to load video analytics");
    }
  };

  const formatWatchTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  const COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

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
            <h1 className="text-3xl font-bold text-gray-900">
              Analytics Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              Track your video performance and audience insights
            </p>
          </div>

          {/* Period Selector */}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>

        {/* Stats Grid */}
        {dashboard && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <Eye className="h-8 w-8 opacity-80" />
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-sm opacity-90 mb-1">Total Views</p>
              <p className="text-3xl font-bold">
                {dashboard.totalViews.toLocaleString()}
              </p>
            </div>

            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <Clock className="h-8 w-8 opacity-80" />
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-sm opacity-90 mb-1">Watch Time</p>
              <p className="text-3xl font-bold">
                {formatWatchTime(dashboard.totalWatchTime)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <Clock className="h-8 w-8 opacity-80" />
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-sm opacity-90 mb-1">Avg Watch Time</p>
              <p className="text-3xl font-bold">
                {formatWatchTime(dashboard.avgWatchTime)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <Monitor className="h-8 w-8 opacity-80" />
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-sm opacity-90 mb-1">Total Videos</p>
              <p className="text-3xl font-bold">{dashboard.totalVideos}</p>
            </div>
          </div>
        )}

        {/* Top Videos */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            Top Performing Videos
          </h2>
          <div className="space-y-4">
            {topVideos.map((video, index) => (
              <div
                key={video._id}
                onClick={() => setSelectedVideo(video._id)}
                className={`flex items-center space-x-4 p-4 rounded-lg cursor-pointer transition-all ${
                  selectedVideo === video._id
                    ? "bg-primary-50 border-2 border-primary-500"
                    : "hover:bg-gray-50 border-2 border-transparent"
                }`}
              >
                <div className="flex-shrink-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center font-bold">
                  {index + 1}
                </div>
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-32 h-18 object-cover rounded"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {video.title}
                  </h3>
                  <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                    <span>{video.views} views</span>
                    <span>{formatWatchTime(video.watchTime)} watch time</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary-600">
                    {video.periodViews}
                  </p>
                  <p className="text-sm text-gray-600">period views</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Video Analytics */}
        {videoAnalytics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Retention Graph */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">
                Audience Retention
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={videoAnalytics.retentionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(value) => `${Math.floor(value / 60)}m`}
                  />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(value) =>
                      `${Math.floor(value / 60)}:${String(
                        Math.floor(value % 60)
                      ).padStart(2, "0")}`
                    }
                    formatter={(value) => [`${value}%`, "Retention"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Geographic Distribution */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">
                Views by Country
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={videoAnalytics.geographicData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="country" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="views" fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Device Breakdown */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">
                Device Distribution
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={videoAnalytics.deviceData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ device, count }) => `${device}: ${count}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {videoAnalytics.deviceData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Traffic Sources */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">
                Traffic Sources
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={videoAnalytics.trafficSources}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ source, count }) => `${source}: ${count}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {videoAnalytics.trafficSources.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Stats Summary */}
            <div className="bg-white rounded-xl shadow-sm p-6 lg:col-span-2">
              <h3 className="text-lg font-bold text-gray-900 mb-6">
                Summary Statistics
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Views</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {videoAnalytics.totalViews}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Unique Views</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {videoAnalytics.uniqueViews}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">
                    Avg Watch Duration
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatWatchTime(videoAnalytics.avgWatchDuration)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Countries</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {videoAnalytics.geographicData.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
