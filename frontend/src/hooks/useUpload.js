import { useState, useCallback } from "react";
import api from "../services/api";
import toast from "react-hot-toast";

export const useUpload = () => {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [videoId, setVideoId] = useState(null);

  const uploadVideo = useCallback(async (file, metadata = {}) => {
    setIsUploading(true);
    setError(null);
    setUploadProgress(0);

    try {
      // Step 1: Initiate upload
      const initResponse = await api.post("/videos/initiate-upload", {
        filename: file.name,
        filesize: file.size,
        title: metadata.title || file.name,
        description: metadata.description || "",
      });

      const {
        videoId: newVideoId,
        uploadId,
        chunkSize,
        totalChunks,
      } = initResponse.data.data;
      setVideoId(newVideoId);

      // Step 2: Upload chunks
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append("chunk", chunk);
        formData.append("uploadId", uploadId);
        formData.append("chunkIndex", chunkIndex);
        formData.append("totalChunks", totalChunks);

        await api.post("/videos/upload-chunk", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        const progress = Math.round(((chunkIndex + 1) / totalChunks) * 100);
        setUploadProgress(progress);
      }

      // Step 3: Complete upload
      await api.post("/videos/complete-upload", {
        videoId: newVideoId,
        uploadId,
        filename: file.name,
        totalChunks,
      });

      setUploadProgress(100);
      toast.success("Upload completed! Processing started...");

      return { success: true, videoId: newVideoId };
    } catch (err) {
      const message = err.response?.data?.message || "Upload failed";
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setIsUploading(false);
    }
  }, []);

  const resetUpload = useCallback(() => {
    setUploadProgress(0);
    setIsUploading(false);
    setError(null);
    setVideoId(null);
  }, []);

  return {
    uploadVideo,
    uploadProgress,
    isUploading,
    error,
    videoId,
    resetUpload,
  };
};
