import React, { useRef } from "react";
import { FaUpload } from "react-icons/fa";

const ImageUploader = ({
  images = [],
  onUpload,
  onRemove,
  onReorder,
  uploading = false,
  multiple = true,
  label = "اضغط أو اسحب الصور هنا للرفع",
  accept = "image/*",
}) => {
  const fileInputRef = useRef();

  const handleFileChange = (e) => {
    if (onUpload) onUpload(e);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div>
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:bg-gray-50 transition mb-2">
        <FaUpload className="text-2xl text-[hsl(173,100%,25%)] mb-2" />
        <span className="text-gray-600">{label}</span>
        <input
          type="file"
          multiple={multiple}
          accept={accept}
          onChange={handleFileChange}
          ref={fileInputRef}
          className="hidden"
        />
      </label>
      {uploading && <div className="text-blue-600">جاري رفع الصور...</div>}
      <div className="flex gap-2 flex-wrap mt-2">
        {Array.isArray(images)
          ? images.map((img, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={img.url}
                  alt="img"
                  className="w-20 h-20 object-cover rounded border"
                />
                {onRemove && (
                  <button
                    type="button"
                    className="absolute top-1 cursor-pointer left-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-80 group-hover:opacity-100"
                    onClick={() => onRemove(idx)}
                    title="حذف الصورة"
                  >
                    ×
                  </button>
                )}
                {onReorder && (
                  <div className="flex flex-col absolute bottom-1 right-1 gap-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        className="bg-gray-200 cursor-pointer rounded text-xs px-1"
                        onClick={() => onReorder(idx, idx - 1)}
                        title="أعلى"
                      >
                        ↑
                      </button>
                    )}
                    {idx < images.length - 1 && (
                      <button
                        type="button"
                        className="bg-gray-200 cursor-pointer rounded text-xs px-1"
                        onClick={() => onReorder(idx, idx + 1)}
                        title="أسفل"
                      >
                        ↓
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          : null}
      </div>
    </div>
  );
};

export default ImageUploader;
