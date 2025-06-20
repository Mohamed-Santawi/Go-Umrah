import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import { collection, addDoc } from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { FaUpload } from "react-icons/fa";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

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

const steps = [
  "معلومات أساسية",
  "التسعير والمخزون",
  "الخيارات والمتغيرات",
  "مراجعة وحفظ",
];

const AdminProductStepperForm = () => {
  const [step, setStep] = useState(0);
  const [product, setProduct] = useState(defaultProduct);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef();
  const navigate = useNavigate();

  // Auth check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Handlers for all fields (same as before)
  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduct((prev) => ({ ...prev, [name]: value }));
  };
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
  // Image upload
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
    } catch {
      setError("فشل رفع الصورة. حاول مرة أخرى.");
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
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
  const moveImage = (from, to) => {
    const imgs = [...product.images];
    const [moved] = imgs.splice(from, 1);
    imgs.splice(to, 0, moved);
    setProduct((prev) => ({ ...prev, images: imgs }));
  };
  // Options/variants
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

  // Step validation
  const validateStep = () => {
    if (step === 0) {
      if (!product.name || !product.description) {
        setError("الاسم والوصف مطلوبان.");
        return false;
      }
    }
    if (step === 1) {
      if (!product.price) {
        setError("السعر مطلوب.");
        return false;
      }
    }
    setError("");
    return true;
  };

  // Clean product before save
  const cleanProduct = (prod) => {
    const cleaned = { ...prod };
    // Remove empty optional fields
    if (!cleaned.sku) delete cleaned.sku;
    if (!cleaned.inventory) delete cleaned.inventory;
    if (!cleaned.status) delete cleaned.status;
    if (!cleaned.tags) delete cleaned.tags;
    if (!cleaned.salePrice) delete cleaned.salePrice;
    // Remove empty options
    if (Array.isArray(cleaned.options)) {
      cleaned.options = cleaned.options.filter(
        (opt) =>
          opt &&
          opt.label &&
          (opt.type !== "list" || (opt.values && opt.values.some((v) => v)))
      );
    }
    // Remove empty images
    if (Array.isArray(cleaned.images)) {
      cleaned.images = cleaned.images.filter((img) => img && img.url);
    }
    return cleaned;
  };

  // Save product
  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const cleaned = cleanProduct(product);
      await addDoc(collection(db, "products"), cleaned);
      navigate("/admin/products");
    } catch {
      setError("فشل حفظ المنتج. حاول مرة أخرى.");
    }
    setSaving(false);
  };

  // Stepper UI
  const Stepper = () => (
    <div className="flex items-center justify-center mb-8">
      {steps.map((s, idx) => (
        <React.Fragment key={s}>
          <div
            className={`flex flex-col items-center ${
              idx === step ? "text-[#0c8a4d]" : "text-gray-400"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border-2 ${
                idx === step
                  ? "border-[#0c8a4d] bg-white"
                  : "border-gray-300 bg-gray-100"
              }`}
            >
              {idx + 1}
            </div>
            <div className="text-xs mt-2 whitespace-nowrap">{s}</div>
          </div>
          {idx < steps.length - 1 && (
            <div className="w-8 h-1 bg-gray-200 mx-2 rounded" />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  // Step content
  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-6">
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
              <label className="block mb-1 font-medium">وصف المنتج *</label>
              <textarea
                name="description"
                value={product.description}
                onChange={handleChange}
                className="w-full p-2 border rounded min-h-[80px]"
                required
              />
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
            {/* Images */}
            <div>
              <label className="block mb-1 font-medium">صور المنتج</label>
              <label
                htmlFor="product-image-upload"
                className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:bg-gray-50 transition mb-2"
              >
                <FaUpload className="text-2xl text-[#0c8a4d] mb-2" />
                <span className="text-gray-600">
                  اضغط أو اسحب الصور هنا للرفع
                </span>
                <input
                  id="product-image-upload"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  ref={fileInputRef}
                  className="hidden"
                />
              </label>
              {uploading && (
                <div className="text-blue-600">جاري رفع الصور...</div>
              )}
              <div className="flex gap-2 flex-wrap mt-2">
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
                      title="حذف الصورة"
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
          </div>
        );
      case 1:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
          </div>
        );
      case 2:
        return (
          <div>
            <label className="block mb-1 font-medium">
              خيارات المنتج (سمات/متغيرات)
            </label>
            <div className="space-y-4">
              {product.options.map((opt, idx) => (
                <div
                  key={idx}
                  className="bg-gray-50 p-3 rounded border relative"
                >
                  {/* Delete option button */}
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
                      onChange={(e) =>
                        updateOption(idx, "type", e.target.value)
                      }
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
                      onChange={(e) =>
                        updateOption(idx, "label", e.target.value)
                      }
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
                      <span>مطلوب</span>
                    </label>
                  </div>
                  {/* Dynamic value input based on type */}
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
                  {opt.type === "text" && (
                    <input
                      type="text"
                      className="w-full p-2 border rounded mt-2"
                      placeholder="نص..."
                      disabled
                    />
                  )}
                  {opt.type === "number" && (
                    <input
                      type="number"
                      className="w-full p-2 border rounded mt-2"
                      placeholder="رقم..."
                      disabled
                    />
                  )}
                  {opt.type === "date" && (
                    <input
                      type="date"
                      className="w-full p-2 border rounded mt-2"
                      placeholder="تاريخ..."
                      disabled
                    />
                  )}
                  {opt.type === "time" && (
                    <input
                      type="time"
                      className="w-full p-2 border rounded mt-2"
                      placeholder="وقت..."
                      disabled
                    />
                  )}
                  {opt.type === "image" && (
                    <input
                      type="file"
                      accept="image/*"
                      className="w-full p-2 border rounded mt-2"
                      disabled
                    />
                  )}
                  {opt.type === "file" && (
                    <input
                      type="file"
                      className="w-full p-2 border rounded mt-2"
                      disabled
                    />
                  )}
                </div>
              ))}
              <button
                type="button"
                className="bg-[#0c8a4d] text-white px-4 py-2 rounded hover:bg-green-800"
                onClick={addOption}
              >
                إضافة خيار
              </button>
            </div>
          </div>
        );
      case 3:
        return (
          <div>
            <div className="bg-gray-50 rounded-lg shadow p-4 mb-6">
              <div className="flex gap-4">
                {product.images[0] && (
                  <img
                    src={product.images[0].url}
                    alt="preview"
                    className="w-24 h-24 object-cover rounded"
                  />
                )}
                <div>
                  <div className="text-lg font-bold text-[#0c8a4d]">
                    {product.name || "اسم المنتج"}
                  </div>
                  <div className="text-gray-600">
                    {product.description || "وصف المنتج..."}
                  </div>
                  <div className="text-[#0c8a4d] font-bold mt-2">
                    {product.price ? `${product.price} ريال` : "السعر"}
                  </div>
                </div>
              </div>
            </div>
            <div className="text-gray-700 mb-4">
              راجع جميع البيانات ثم اضغط حفظ لإضافة المنتج.
            </div>
            {saving ? (
              <div className="text-blue-600">جاري الحفظ...</div>
            ) : (
              <button
                type="button"
                className="bg-[#0c8a4d] text-white px-6 py-3 rounded hover:bg-green-800"
                onClick={handleSave}
              >
                حفظ المنتج
              </button>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center py-8">
      <div className="w-full max-w-2xl bg-white rounded-lg shadow-lg p-8">
        <Stepper />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (validateStep()) setStep(step + 1);
          }}
        >
          {renderStep()}
          {/* Navigation */}
          <div className="flex justify-between mt-8">
            {step > 0 && step < steps.length && (
              <button
                type="button"
                className="px-6 py-2 rounded bg-gray-200"
                onClick={() => setStep(step - 1)}
              >
                رجوع
              </button>
            )}
            {step < steps.length - 1 && (
              <button
                type="submit"
                className="px-6 py-2 rounded bg-[#0c8a4d] text-white hover:bg-green-800"
              >
                التالي
              </button>
            )}
          </div>
          {error && (
            <div className="text-red-600 text-center mt-4">{error}</div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AdminProductStepperForm;
