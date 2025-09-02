import React, { useRef, useState } from "react";
import { storage } from "../firebase/config";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { FaUpload, FaTrash } from "react-icons/fa";

const SingleImageUploader = ({
  onImageUpload,
  currentImageUrl = "",
  uploadPath = "images",
  label = "اضغط أو اسحب الصورة هنا للرفع",
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef();

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("يرجى اختيار ملف صورة صحيح");
      setUploadSuccess(false);
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة يجب أن يكون أقل من 5 ميجابايت");
      setUploadSuccess(false);
      return;
    }

    setFileName(file.name);
    setUploading(true);
    setError("");
    setUploadSuccess(false);

    try {
      // Create storage reference
      const storageRef = ref(
        storage,
        `${uploadPath}/${Date.now()}_${file.name}`
      );

      // Upload file
      await uploadBytes(storageRef, file);

      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);
      console.log("Successfully got download URL:", downloadURL);

      // Call the callback with the URL
      if (typeof onImageUpload === "function") {
        console.log("Calling onImageUpload with URL:", downloadURL);
        await onImageUpload(downloadURL);
        console.log("onImageUpload callback completed");
      } else {
        console.warn("onImageUpload is not a function:", onImageUpload);
      }

      setUploadSuccess(true);
    } catch (err) {
      console.error("Upload error:", err);
      setError("فشل رفع الصورة. حاول مرة أخرى.");
      setUploadSuccess(false);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    if (currentImageUrl) {
      try {
        const imagePath = currentImageUrl.split("/o/")[1]?.split("?")[0];
        if (imagePath) {
          const decodedPath = decodeURIComponent(imagePath);
          const storageRef = ref(storage, decodedPath);
          await deleteObject(storageRef);
        }
      } catch (err) {
        console.error("Error deleting image:", err);
      }
    }
    onImageUpload("");
    setFileName("");
    setUploadSuccess(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const event = { target: { files: [files[0]] } };
      handleFileChange(event);
    }
  };

  return (
    <div className="space-y-4">
      <label
        className="flex flex-col items-center justify-center border-2 border-dashed border-[hsl(173,100%,25%)] rounded-lg p-6 cursor-pointer hover:bg-gray-50 transition"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <FaUpload className="text-3xl text-[hsl(173,100%,25%)] mb-2" />
        <span className="text-[hsl(173,100%,25%)]">{label}</span>
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          ref={fileInputRef}
          className="hidden"
        />
      </label>

      {uploading && (
        <div className="text-center">
          <div className="inline-flex items-center px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg">
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            جاري رفع الصورة...
          </div>
        </div>
      )}

      {error && (
        <div className="text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 text-center">
          {error}
        </div>
      )}

      {fileName && uploadSuccess && (
        <div className="flex items-center justify-between bg-green-50 border border-green-200 p-3 rounded-lg">
          <span className="text-green-700">تم رفع: {fileName}</span>
          <svg
            className="w-5 h-5 text-green-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M5 13l4 4L19 7"
            ></path>
          </svg>
        </div>
      )}

      {currentImageUrl && (
        <div className="mt-4">
          <div className="relative inline-block w-full">
            <img
              src={currentImageUrl}
              alt="Preview"
              className="w-full h-48 object-cover rounded-lg border border-[hsl(173,100%,25%)]"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600 transition-colors shadow-lg"
              title="حذف الصورة"
            >
              <FaTrash className="text-sm" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SingleImageUploader;
