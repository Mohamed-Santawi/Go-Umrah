import React, { useState, useRef } from "react";
import { db, storage } from "../firebase/config";
import { collection, addDoc, updateDoc, doc } from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

const defaultProduct = {
  name: "",
  description: "",
  price: "",
  salePrice: "",
  sku: "",
  inventory: "",
  status: "active",
  categories: [],
  tags: "",
  images: [],
  options: [],
};

const optionTypes = [
  { value: "list", label: "قائمة" },
  { value: "text", label: "نص" },
  { value: "number", label: "رقم" },
  { value: "date", label: "تاريخ" },
  { value: "time", label: "وقت" },
  { value: "image", label: "صورة" },
  { value: "file", label: "ملف" },
];

const categoriesList = ["عمرة كاملة", "عمرة ترانزيت", "عمرة مرنة"];

const AdminProductForm = ({ onClose, onSave, initialData, mode = "add" }) => {
  const [product, setProduct] = useState(initialData || defaultProduct);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef();

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduct((prev) => ({ ...prev, [name]: value }));
  };

  // Handle categories (multi-select)
  const handleCategoryChange = (cat) => {
    setProduct((prev) => {
      const exists = prev.categories.includes(cat);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  };

  // Handle image upload
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    try {
      const uploaded = await Promise.all(
        files.map(async (file) => {
          const storageRef = ref(
            storage,
            `products/${Date.now()}_${file.name}`
          );
          await uploadBytes(storageRef, file);
          const url = await getDownloadURL(storageRef);
          return { url, name: file.name, ref: storageRef.fullPath };
        })
      );
      setProduct((prev) => ({
        ...prev,
        images: [...prev.images, ...uploaded],
      }));
    } catch (err) {
      setError("فشل رفع الصورة. حاول مرة أخرى.");
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Remove image
  const handleRemoveImage = async (idx) => {
    const img = product.images[idx];
    if (img.ref) {
      await deleteObject(ref(storage, img.ref));
    }
    setProduct((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  // Reorder images
  const moveImage = (from, to) => {
    const imgs = [...product.images];
    const [moved] = imgs.splice(from, 1);
    imgs.splice(to, 0, moved);
    setProduct((prev) => ({ ...prev, images: imgs }));
  };

  // Handle options
  const addOption = () => {
    setProduct((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        { type: "list", label: "", values: [""], required: false },
      ],
    }));
  };
  const updateOption = (idx, field, value) => {
    setProduct((prev) => {
      const options = [...prev.options];
      options[idx][field] = value;
      return { ...prev, options };
    });
  };
  const updateOptionValue = (idx, vIdx, value) => {
    setProduct((prev) => {
      const options = [...prev.options];
      options[idx].values[vIdx] = value;
      return { ...prev, options };
    });
  };
  const addOptionValue = (idx) => {
    setProduct((prev) => {
      const options = [...prev.options];
      options[idx].values.push("");
      return { ...prev, options };
    });
  };
  const removeOption = (idx) => {
    setProduct((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== idx),
    }));
  };
  const removeOptionValue = (idx, vIdx) => {
    setProduct((prev) => {
      const options = [...prev.options];
      options[idx].values.splice(vIdx, 1);
      return { ...prev, options };
    });
  };

  // Save product
  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    if (!product.name || !product.price) {
      setError("الاسم والسعر مطلوبان.");
      return;
    }
    try {
      if (mode === "add") {
        await addDoc(collection(db, "products"), product);
      } else if (mode === "edit" && initialData?.id) {
        await updateDoc(doc(db, "products", initialData.id), product);
      }
      if (onSave) onSave();
      if (onClose) onClose();
    } catch (err) {
      setError("فشل حفظ المنتج. حاول مرة أخرى.");
    }
  };

  // Live preview (simple)
  const preview = (
    <div className="bg-gray-50 rounded-lg shadow p-4 mt-6">
      <div className="flex gap-4">
        {product.images[0] && (
          <img
            src={product.images[0].url}
            alt="preview"
            className="w-24 h-24 object-cover rounded"
          />
        )}
        <div>
          <div className="text-lg font-bold text-[hsl(173,100%,25%)]">
            {product.name || "اسم المنتج"}
          </div>
          <div className="text-gray-600">
            {product.description || "وصف المنتج..."}
          </div>
          <div className="text-[hsl(173,100%,25%)] font-bold mt-2">
            {product.price ? `${product.price} ريال` : "السعر"}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block mb-1 font-medium">اسم المنتج *</label>
          <input
            name="name"
            value={product.name}
            onChange={handleChange}
            className="w-full p-2 border rounded"
            required
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">السعر *</label>
          <input
            name="price"
            value={product.price}
            onChange={handleChange}
            type="number"
            className="w-full p-2 border rounded"
            required
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">سعر العرض</label>
          <input
            name="salePrice"
            value={product.salePrice}
            onChange={handleChange}
            type="number"
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">SKU</label>
          <input
            name="sku"
            value={product.sku}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">المخزون</label>
          <input
            name="inventory"
            value={product.inventory}
            onChange={handleChange}
            type="number"
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block mb-1 font-medium">الحالة</label>
          <select
            name="status"
            value={product.status}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          >
            <option value="active">نشط</option>
            <option value="inactive">غير نشط</option>
          </select>
        </div>
        <div>
          <label className="block mb-1 font-medium">التصنيفات</label>
          <div className="flex flex-wrap gap-2">
            {categoriesList.map((cat) => (
              <label key={cat} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={product.categories.includes(cat)}
                  onChange={() => handleCategoryChange(cat)}
                />
                {cat}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block mb-1 font-medium">الوسوم</label>
          <input
            name="tags"
            value={product.tags}
            onChange={handleChange}
            className="w-full p-2 border rounded"
            placeholder="مثال: سريع، فاخر..."
          />
        </div>
      </div>
      <div>
        <label className="block mb-1 font-medium">وصف المنتج</label>
        <textarea
          name="description"
          value={product.description}
          onChange={handleChange}
          className="w-full p-2 border rounded min-h-[80px]"
        />
      </div>
      {/* Images */}
      <div>
        <label className="block mb-1 font-medium">صور المنتج</label>
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleImageUpload}
          ref={fileInputRef}
          className="mb-2"
        />
        {uploading && <div className="text-blue-600">جاري رفع الصور...</div>}
        <div className="flex gap-2 flex-wrap">
          {product.images.map((img, idx) => (
            <div key={idx} className="relative group">
              <img
                src={img.url}
                alt="img"
                className="w-20 h-20 object-cover rounded border"
              />
              <button
                type="button"
                className="absolute top-1 left-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-80 group-hover:opacity-100"
                onClick={() => handleRemoveImage(idx)}
                title="حذف"
              >
                ×
              </button>
              <div className="flex flex-col absolute bottom-1 right-1 gap-1">
                {idx > 0 && (
                  <button
                    type="button"
                    className="bg-gray-200 rounded text-xs px-1"
                    onClick={() => moveImage(idx, idx - 1)}
                    title="أعلى"
                  >
                    ↑
                  </button>
                )}
                {idx < product.images.length - 1 && (
                  <button
                    type="button"
                    className="bg-gray-200 rounded text-xs px-1"
                    onClick={() => moveImage(idx, idx + 1)}
                    title="أسفل"
                  >
                    ↓
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Options/Variants */}
      <div>
        <label className="block mb-1 font-medium">
          خيارات المنتج (سمات/متغيرات)
        </label>
        <div className="space-y-4">
          {product.options.map((opt, idx) => (
            <div key={idx} className="bg-gray-50 p-3 rounded border relative">
              <button
                type="button"
                className="absolute top-2 left-2 text-red-500 hover:text-red-700"
                onClick={() => removeOption(idx)}
                title="حذف الخيار"
              >
                ×
              </button>
              <div className="flex gap-2 mb-2">
                <select
                  value={opt.type}
                  onChange={(e) => updateOption(idx, "type", e.target.value)}
                  className="p-2 border rounded"
                >
                  {optionTypes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={opt.label}
                  onChange={(e) => updateOption(idx, "label", e.target.value)}
                  className="p-2 border rounded flex-1"
                  placeholder="اسم الخيار (مثال: اللون)"
                />
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={!!opt.required}
                    onChange={(e) =>
                      updateOption(idx, "required", e.target.checked)
                    }
                  />
                  مطلوب
                </label>
              </div>
              {opt.type === "list" && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {opt.values.map((v, vIdx) => (
                      <div key={vIdx} className="flex gap-1 items-center">
                        <input
                          type="text"
                          value={v}
                          onChange={(e) =>
                            updateOptionValue(idx, vIdx, e.target.value)
                          }
                          className="p-2 border rounded"
                          placeholder="قيمة"
                        />
                        <button
                          type="button"
                          className="text-red-500"
                          onClick={() => removeOptionValue(idx, vIdx)}
                          title="حذف"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="bg-gray-200 px-2 rounded"
                      onClick={() => addOptionValue(idx)}
                    >
                      إضافة قيمة
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <button
            type="button"
            className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded hover:bg-[hsl(173,100%,20%)]"
            onClick={addOption}
          >
            إضافة خيار
          </button>
        </div>
      </div>
      {/* Error */}
      {error && <div className="text-red-600 text-center">{error}</div>}
      {/* Actions */}
      <div className="flex gap-4 justify-end">
        <button
          type="button"
          className="px-6 py-2 rounded bg-gray-200"
          onClick={onClose}
        >
          إلغاء
        </button>
        <button
          type="submit"
          className="px-6 py-2 rounded bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,20%)]"
        >
          {mode === "add" ? "حفظ المنتج" : "تحديث المنتج"}
        </button>
      </div>
      {/* Live Preview */}
      {preview}
    </form>
  );
};

export default AdminProductForm;
