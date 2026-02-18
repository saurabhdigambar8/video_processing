import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Play,
  TrendingUp,
  Users,
  Video,
  ArrowRight,
  Search,
} from "lucide-react";
import api from "../services/api";
import { VideoCard } from "../components/video/VideoCard";
import toast from "react-hot-toast";
import { Upload } from "./Upload";

export const Home = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    fetchPublicVideos();
  }, [category]);

  const fetchPublicVideos = async () => {
    try {
      setLoading(true);
      const response = await api.get("/videos/public", {
        params: {
          page: 1,
          limit: 12,
          category: category !== "all" ? category : undefined,
        },
      });
      setVideos(response.data.data.videos);
    } catch (error) {
      toast.error("Failed to load videos");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const response = await api.get("/videos/public", {
        params: { search: searchQuery },
      });
      setVideos(response.data.data.videos);
    } catch (error) {
      toast.error("Search failed");
    }
  };

  const categories = [
    { id: "all", name: "All Videos" },
    { id: "tutorial", name: "Tutorials" },
    { id: "demo", name: "Demos" },
    { id: "product", name: "Products" },
    { id: "entertainment", name: "Entertainment" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div>
              <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
                Share Your Videos
                <span className="block text-primary-200">With The World</span>
              </h1>
              <p className="text-xl text-primary-100 mb-8 leading-relaxed">
                Upload, process, and stream videos with AI-powered captions,
                analytics, and adaptive quality streaming. Built for creators,
                by creators.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  to="/register"
                  className="bg-white text-primary-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-primary-50 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  to="/login"
                  className="bg-primary-800 bg-opacity-50 backdrop-blur-sm text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-opacity-70 transition-all duration-200 border-2 border-white border-opacity-20"
                >
                  Sign In
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-8 mt-12 pt-12 border-t border-primary-400 border-opacity-30">
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Video className="h-6 w-6 text-primary-200" />
                    <p className="text-3xl font-bold">1000+</p>
                  </div>
                  <p className="text-primary-200 text-sm">Videos Hosted</p>
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Users className="h-6 w-6 text-primary-200" />
                    <p className="text-3xl font-bold">500+</p>
                  </div>
                  <p className="text-primary-200 text-sm">Active Users</p>
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <TrendingUp className="h-6 w-6 text-primary-200" />
                    <p className="text-3xl font-bold">99.9%</p>
                  </div>
                  <p className="text-primary-200 text-sm">Uptime</p>
                </div>
              </div>
            </div>

            {/* Right Content - Feature Preview */}
            <div className="hidden lg:block">
              <div className="relative">
                <div className="bg-white bg-opacity-10 backdrop-blur-lg rounded-2xl p-8 border border-white border-opacity-20 shadow-2xl">
                  <div className="space-y-6">
                    <div className="flex items-center space-x-4">
                      <div className="bg-green-500 h-12 w-12 rounded-xl flex items-center justify-center">
                        <Play className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">
                          Instant Playback
                        </h3>
                        <p className="text-primary-100 text-sm">
                          Start watching immediately
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="bg-blue-500 h-12 w-12 rounded-xl flex items-center justify-center">
                        <TrendingUp className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">
                          Real-time Analytics
                        </h3>
                        <p className="text-primary-100 text-sm">
                          Track your audience
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="bg-purple-500 h-12 w-12 rounded-xl flex items-center justify-center">
                        <Video className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">AI Captions</h3>
                        <p className="text-primary-100 text-sm">
                          Auto-generated subtitles
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Decorative elements */}
                <div className="absolute -top-4 -right-4 h-24 w-24 bg-primary-400 rounded-full opacity-20 blur-xl"></div>
                <div className="absolute -bottom-4 -left-4 h-32 w-32 bg-primary-300 rounded-full opacity-20 blur-xl"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Professional video platform features without the complexity
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-gradient-to-br from-primary-50 to-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow duration-300 border border-primary-100">
              <div className="bg-primary-600 h-14 w-14 rounded-xl flex items-center justify-center mb-6">
                <Play className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Adaptive Streaming
              </h3>
              <p className="text-gray-600 leading-relaxed">
                HLS streaming with automatic quality adjustment. Smooth playback
                on any device, any connection.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-gradient-to-br from-blue-50 to-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow duration-300 border border-blue-100">
              <div className="bg-blue-600 h-14 w-14 rounded-xl flex items-center justify-center mb-6">
                <Video className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                AI-Powered Captions
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Automatic caption generation using Whisper AI. Searchable
                transcripts with timestamps.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-gradient-to-br from-green-50 to-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow duration-300 border border-green-100">
              <div className="bg-green-600 h-14 w-14 rounded-xl flex items-center justify-center mb-6">
                <TrendingUp className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Advanced Analytics
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Track views, retention, geographic distribution, and audience
                behavior in real-time.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-gradient-to-br from-purple-50 to-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow duration-300 border border-purple-100">
              <div className="bg-purple-600 h-14 w-14 rounded-xl flex items-center justify-center mb-6">
                <Upload className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Resumable Uploads
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Chunked uploads with automatic resume. Upload files up to 2GB
                with reliability.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="bg-gradient-to-br from-orange-50 to-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow duration-300 border border-orange-100">
              <div className="bg-orange-600 h-14 w-14 rounded-xl flex items-center justify-center mb-6">
                <Search className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Transcript Search
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Search video content by spoken words. Jump directly to relevant
                moments.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="bg-gradient-to-br from-pink-50 to-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow duration-300 border border-pink-100">
              <div className="bg-pink-600 h-14 w-14 rounded-xl flex items-center justify-center mb-6">
                <Video className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Video Clips
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Create and share short clips. Generate shareable links with
                custom expiry times.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search Section */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search videos..."
                className="w-full px-6 py-4 pr-14 rounded-xl border-2 border-gray-200 focus:border-primary-500 focus:ring-4 focus:ring-primary-100 outline-none text-lg"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary-600 text-white p-3 rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Search className="h-5 w-5" />
              </button>
            </div>
          </form>

          {/* Category Filter */}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`px-6 py-2 rounded-full font-medium transition-all duration-200 ${
                  category === cat.id
                    ? "bg-primary-600 text-white shadow-lg"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Videos Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">
              Trending Videos
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-gray-200 aspect-video rounded-lg mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : videos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos.map((video) => (
                <VideoCard key={video._id} video={video} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Video className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-xl text-gray-600">No videos found</p>
              <p className="text-gray-500 mt-2">
                Try adjusting your search or filters
              </p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-primary-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            Join thousands of creators sharing their content with the world.
            Start uploading today, completely free.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center space-x-2 bg-white text-primary-600 px-10 py-5 rounded-xl font-bold text-lg hover:bg-primary-50 transition-all duration-200 shadow-xl hover:shadow-2xl transform hover:-translate-y-1"
          >
            <span>Create Your Account</span>
            <ArrowRight className="h-6 w-6" />
          </Link>
        </div>
      </section>
    </div>
  );
};
