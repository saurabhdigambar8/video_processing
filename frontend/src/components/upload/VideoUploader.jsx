// import { useState, useCallback } from "react";
// import { useDropzone } from "react-dropzone";
// import { Upload, X, CheckCircle, AlertCircle } from "lucide-react";
// import { useUpload } from "../../hooks/useUpload";
// import { useNavigate } from "react-router-dom";

// export const VideoUploader = () => {
//   const [selectedFile, setSelectedFile] = useState(null);
//   const [metadata, setMetadata] = useState({ title: "", description: "" });
//   const { uploadVideo, uploadProgress, isUploading, error } = useUpload();
//   const navigate = useNavigate();

//   const onDrop = useCallback((acceptedFiles) => {
//     if (acceptedFiles.length > 0) {
//       const file = acceptedFiles[0];
//       setSelectedFile(file);
//       setMetadata((prev) => ({
//         ...prev,
//         title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
//       }));
//     }
//   }, []);

//   const { getRootProps, getInputProps, isDragActive } = useDropzone({
//     onDrop,
//     accept: {
//       "video/*": [".mp4", ".mov", ".avi", ".mkv", ".webm"],
//     },
//     maxFiles: 1,
//     maxSize: 2147483648, // 2GB
//     disabled: isUploading,
//   });

//   const handleUpload = async () => {
//     if (!selectedFile) return;

//     const result = await uploadVideo(selectedFile, metadata);

//     if (result.success) {
//       setTimeout(() => {
//         navigate("/dashboard");
//       }, 2000);
//     }
//   };

//   const handleRemove = () => {
//     setSelectedFile(null);
//     setMetadata({ title: "", description: "" });
//   };

//   const formatFileSize = (bytes) => {
//     if (bytes === 0) return "0 Bytes";
//     const k = 1024;
//     const sizes = ["Bytes", "KB", "MB", "GB"];
//     const i = Math.floor(Math.log(bytes) / Math.log(k));
//     return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
//   };

//   return (
//     <div className="max-w-4xl mx-auto p-6">
//       <div className="bg-white rounded-lg shadow-lg p-8">
//         <h2 className="text-3xl font-bold text-gray-900 mb-6">Upload Video</h2>

//         {!selectedFile ? (
//           <div
//             {...getRootProps()}
//             className={`border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-all duration-200 ${
//               isDragActive
//                 ? "border-primary-500 bg-primary-50 scale-105"
//                 : "border-gray-300 hover:border-primary-400 hover:bg-gray-50"
//             }`}
//           >
//             <input {...getInputProps()} />
//             <Upload
//               className={`mx-auto h-16 w-16 mb-4 ${
//                 isDragActive ? "text-primary-500" : "text-gray-400"
//               }`}
//             />
//             <p className="text-xl font-medium text-gray-700 mb-2">
//               {isDragActive
//                 ? "Drop your video here"
//                 : "Drag & drop your video here"}
//             </p>
//             <p className="text-sm text-gray-500 mb-4">
//               or click to browse files
//             </p>
//             <p className="text-xs text-gray-400">
//               Supported formats: MP4, MOV, AVI, MKV, WebM • Max size: 2GB
//             </p>
//           </div>
//         ) : (
//           <div className="space-y-6">
//             {/* File Info */}
//             <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
//               <div className="flex items-start justify-between mb-4">
//                 <div className="flex items-start space-x-4">
//                   <div className="h-12 w-12 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
//                     <Upload className="h-6 w-6 text-primary-600" />
//                   </div>
//                   <div className="flex-1 min-w-0">
//                     <p className="font-semibold text-gray-900 truncate">
//                       {selectedFile.name}
//                     </p>
//                     <p className="text-sm text-gray-500 mt-1">
//                       {formatFileSize(selectedFile.size)} • {selectedFile.type}
//                     </p>
//                   </div>
//                 </div>
//                 {!isUploading && (
//                   <button
//                     onClick={handleRemove}
//                     className="text-gray-400 hover:text-gray-600 transition-colors"
//                   >
//                     <X className="h-5 w-5" />
//                   </button>
//                 )}
//               </div>

//               {/* Progress */}
//               {isUploading && (
//                 <div className="space-y-3">
//                   <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
//                     <div
//                       className="bg-primary-600 h-3 rounded-full transition-all duration-300 ease-out"
//                       style={{ width: `${uploadProgress}%` }}
//                     />
//                   </div>
//                   <div className="flex items-center justify-between text-sm">
//                     <span className="text-gray-600">
//                       {uploadProgress < 100 ? "Uploading..." : "Processing..."}
//                     </span>
//                     <span className="font-medium text-primary-600">
//                       {uploadProgress}%
//                     </span>
//                   </div>
//                 </div>
//               )}

//               {/* Success */}
//               {uploadProgress === 100 && !isUploading && (
//                 <div className="flex items-center justify-center space-x-2 text-green-600 py-2">
//                   <CheckCircle className="h-5 w-5" />
//                   <span className="font-medium">
//                     Upload complete! Processing started...
//                   </span>
//                 </div>
//               )}

//               {/* Error */}
//               {error && (
//                 <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg">
//                   <AlertCircle className="h-5 w-5 flex-shrink-0" />
//                   <span className="text-sm">{error}</span>
//                 </div>
//               )}
//             </div>

//             {/* Metadata Form */}
//             {!isUploading && uploadProgress === 0 && (
//               <div className="space-y-4">
//                 <div>
//                   <label
//                     htmlFor="title"
//                     className="block text-sm font-medium text-gray-700 mb-2"
//                   >
//                     Video Title *
//                   </label>
//                   <input
//                     type="text"
//                     id="title"
//                     value={metadata.title}
//                     onChange={(e) =>
//                       setMetadata((prev) => ({
//                         ...prev,
//                         title: e.target.value,
//                       }))
//                     }
//                     className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
//                     placeholder="Enter video title"
//                     required
//                   />
//                 </div>

//                 <div>
//                   <label
//                     htmlFor="description"
//                     className="block text-sm font-medium text-gray-700 mb-2"
//                   >
//                     Description
//                   </label>
//                   <textarea
//                     id="description"
//                     value={metadata.description}
//                     onChange={(e) =>
//                       setMetadata((prev) => ({
//                         ...prev,
//                         description: e.target.value,
//                       }))
//                     }
//                     rows={4}
//                     className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
//                     placeholder="Describe your video (optional)"
//                   />
//                 </div>

//                 <button
//                   onClick={handleUpload}
//                   disabled={!metadata.title.trim()}
//                   className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center space-x-2"
//                 >
//                   <Upload className="h-5 w-5" />
//                   <span>Start Upload</span>
//                 </button>
//               </div>
//             )}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };


import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import { useUpload } from "../../hooks/useUpload";
import { useNavigate } from "react-router-dom";

export const VideoUploader = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [metadata, setMetadata] = useState({ title: "", description: "" });
  const { uploadVideo, uploadProgress, isUploading, error } = useUpload();
  const navigate = useNavigate();

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      setSelectedFile(file);
      setMetadata((prev) => ({
        ...prev,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
      }));
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "video/*": [".mp4", ".mov", ".avi", ".mkv", ".webm"],
    },
    maxFiles: 1,
    maxSize: 2147483648, // 2GB
    disabled: isUploading,
  });

  const handleUpload = async () => {
    if (!selectedFile) return;

    const result = await uploadVideo(selectedFile, metadata);

    if (result.success) {
      setTimeout(() => {
        navigate("/dashboard");
      }, 2000);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setMetadata({ title: "", description: "" });
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Upload Video
          </h2>

          {!selectedFile ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-all duration-200 ${
                isDragActive
                  ? "border-primary-500 bg-primary-50 scale-105"
                  : "border-gray-300 hover:border-primary-400 hover:bg-gray-50"
              }`}
            >
              <input {...getInputProps()} />
              <Upload
                className={`mx-auto h-16 w-16 mb-4 ${
                  isDragActive ? "text-primary-500" : "text-gray-400"
                }`}
              />
              <p className="text-xl font-medium text-gray-700 mb-2">
                {isDragActive
                  ? "Drop your video here"
                  : "Drag & drop your video here"}
              </p>
              <p className="text-sm text-gray-500 mb-4">
                or click to browse files
              </p>
              <p className="text-xs text-gray-400">
                Supported formats: MP4, MOV, AVI, MKV, WebM • Max size: 2GB
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* File Info */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4">
                    <div className="h-12 w-12 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Upload className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatFileSize(selectedFile.size)} •{" "}
                        {selectedFile.type}
                      </p>
                    </div>
                  </div>
                  {!isUploading && (
                    <button
                      onClick={handleRemove}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                </div>

                {/* Progress */}
                {isUploading && (
                  <div className="space-y-3">
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-primary-600 h-3 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">
                        {uploadProgress < 100
                          ? "Uploading..."
                          : "Processing..."}
                      </span>
                      <span className="font-medium text-primary-600">
                        {uploadProgress}%
                      </span>
                    </div>
                  </div>
                )}

                {/* Success */}
                {uploadProgress === 100 && !isUploading && (
                  <div className="flex items-center justify-center space-x-2 text-green-600 py-2">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">
                      Upload complete! Processing started...
                    </span>
                  </div>
                )}

                {/* Error */}
                {error && (
                  <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg">
                    <AlertCircle className="h-5 w-5 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}
              </div>

              {/* Metadata Form */}
              {!isUploading && uploadProgress === 0 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="title"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Video Title *
                    </label>
                    <input
                      type="text"
                      id="title"
                      value={metadata.title}
                      onChange={(e) =>
                        setMetadata((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Enter video title"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="description"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Description
                    </label>
                    <textarea
                      id="description"
                      value={metadata.description}
                      onChange={(e) =>
                        setMetadata((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                      placeholder="Describe your video (optional)"
                    />
                  </div>

                  <button
                    onClick={handleUpload}
                    disabled={!metadata.title.trim()}
                    className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center space-x-2"
                  >
                    <Upload className="h-5 w-5" />
                    <span>Start Upload</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};