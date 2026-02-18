import { Link } from "react-router-dom";
import { Eye, Clock, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const VideoCard = ({ video }) => {
  const formatDuration = (seconds) => {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, "0")}`;
  };

  const formatViews = (views) => {
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
    return views;
  };

  const getStatusBadge = (status) => {
    const badges = {
      uploading: { text: "Uploading", class: "bg-blue-100 text-blue-800" },
      processing: {
        text: "Processing",
        class: "bg-yellow-100 text-yellow-800",
      },
      ready: { text: "Ready", class: "bg-green-100 text-green-800" },
      failed: { text: "Failed", class: "bg-red-100 text-red-800" },
    };
    return badges[status] || badges.ready;
  };

  const badge = getStatusBadge(video.status);

  return (
    <Link
      to={`/watch/${video._id}`}
      className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-gray-200 overflow-hidden">
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-400 to-primary-600">
            <span className="text-white text-2xl font-bold">
              {video.title?.charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        {/* Duration Badge */}
        {video.metadata?.duration && (
          <div className="absolute bottom-2 right-2 bg-black bg-opacity-80 text-white text-xs px-2 py-1 rounded">
            {formatDuration(video.metadata.duration)}
          </div>
        )}

        {/* Status Badge */}
        {video.status !== "ready" && (
          <div className="absolute top-2 left-2">
            <span
              className={`${badge.class} text-xs px-2 py-1 rounded-full font-medium`}
            >
              {badge.text}
            </span>
          </div>
        )}

        {/* Processing Progress */}
        {video.status === "processing" && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200">
            <div
              className="h-full bg-primary-600 transition-all duration-300"
              style={{ width: `${video.processingProgress || 0}%` }}
            />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-primary-600 transition-colors">
          {video.title}
        </h3>

        {video.description && (
          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
            {video.description}
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Eye className="h-4 w-4" />
              <span>{formatViews(video.views)} views</span>
            </div>
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>
                {formatDistanceToNow(new Date(video.createdAt), {
                  addSuffix: true,
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Tags */}
        {video.tags && video.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {video.tags.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
};
