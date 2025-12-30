import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import { collection, addDoc, updateDoc, doc } from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { FaUpload } from "react-icons/fa";
import ImageUploader from "../components/ImageUploader";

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
  tripType: "",
  category: "hajj", // Default to hajj
  // New fields for flexible product cards
  badge: "", // e.g., "الأكثر طلباً", "عرض خاص", etc.
  features: [], // Array of feature strings
  showBadge: false,
  showFeatures: true,
  cardStyle: "default", // default, featured, premium
};

const optionTypes = [
  { value: "list", label: "قائمة" },
  { value: "radio", label: "اختيار (راديو)" },
  { value: "text", label: "نص" },
  { value: "number", label: "رقم" },
  { value: "date", label: "تاريخ" },
  { value: "time", label: "وقت" },
  { value: "image", label: "صورة" },
  { value: "file", label: "ملف" },
];

const steps = [
  "معلومات أساسية",
  "التسعير والمخزون",
  "تخصيص البطاقة",
  "الخيارات والمتغيرات",
  "مراجعة وحفظ",
];

const AdminHajjStepperForm = ({
  onClose,
  onSave,
  productToEdit,
  defaultCategory = "hajj",
}) => {
  const [step, setStep] = useState(0);
  const [product, setProduct] = useState({
    ...defaultProduct,
    category: defaultCategory,
  });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef();
  const navigate = useNavigate();
  const [loginStatus, setLoginStatus] = useState("");
  const [toast, setToast] = useState("");

  // Auth check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (auth.currentUser) {
      setLoginStatus(`مسجل الدخول: ${auth.currentUser.email}`);
    } else {
      setLoginStatus("غير مسجل الدخول");
    }
  }, []);

  // Pre-fill form if editing
  useEffect(() => {
    if (productToEdit) {
      setProduct(productToEdit);
    } else {
      setProduct({ ...defaultProduct, category: defaultCategory });
    }
  }, [productToEdit, defaultCategory]);

  // Handlers for all fields
  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduct((prev) => ({ ...prev, [name]: value }));
  };

  // Main product image upload logic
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

  // Option image upload logic
  const handleOptionImageUpload = async (idx, e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const storageRef = ref(
        storage,
        `option-images/${Date.now()}_${file.name}`
      );
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setProduct((prev) => {
        const options = [...prev.options];
        options[idx].values = [url];
        return { ...prev, options };
      });
    } catch {
      setError("فشل رفع صورة الخيار. حاول مرة أخرى.");
    }
    setUploading(false);
  };

  const handleRemoveOptionImage = async (idx) => {
    const url = product.options[idx].values[0];
    if (url) {
      // Try to delete from storage if possible (optional)
    }
    setProduct((prev) => {
      const options = [...prev.options];
      options[idx].values = [];
      return { ...prev, options };
    });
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
      const newOptions = [...prev.options];
      newOptions[idx] = { ...newOptions[idx], [field]: value };
      if (field === "type") {
        // Initialize values array based on option type
        if (value === "list" || value === "radio") {
          newOptions[idx].values = [""]; // Start with one empty value for user to fill
          newOptions[idx].prices = [""]; // Start with one empty price for user to fill
        } else if (value === "image") {
          newOptions[idx].values = []; // Empty for image upload
          newOptions[idx].prices = []; // Empty for image upload
        } else {
          // For text, number, date, time, file - no predefined values needed
          newOptions[idx].values = [];
          newOptions[idx].prices = [];
        }
      }
      return { ...prev, options: newOptions };
    });
  };

  const updateOptionValue = (idx, vIdx, value) => {
    setProduct((prev) => {
      const newOptions = [...prev.options];
      const newValues = [...newOptions[idx].values];
      newValues[vIdx] = value;
      newOptions[idx] = { ...newOptions[idx], values: newValues };
      return { ...prev, options: newOptions };
    });
  };

  const updateOptionPrice = (idx, vIdx, price) => {
    setProduct((prev) => {
      const newOptions = [...prev.options];
      const newPrices = [...(newOptions[idx].prices || [])];
      newPrices[vIdx] = price;
      newOptions[idx] = { ...newOptions[idx], prices: newPrices };
      return { ...prev, options: newOptions };
    });
  };

  const addOptionValue = (idx) => {
    setProduct((prev) => {
      const newOptions = [...prev.options];
      const newValues = [...newOptions[idx].values, ""];
      const newPrices = [...(newOptions[idx].prices || []), ""];
      newOptions[idx] = {
        ...newOptions[idx],
        values: newValues,
        prices: newPrices,
      };
      return { ...prev, options: newOptions };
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
      if (options[idx].prices) {
        options[idx].prices.splice(vIdx, 1);
      }
      return { ...prev, options };
    });
  };

  // New functions for managing features and badges
  const addFeature = () => {
    setProduct((prev) => ({
      ...prev,
      features: [...prev.features, ""],
    }));
  };

  const updateFeature = (idx, value) => {
    setProduct((prev) => {
      const features = [...prev.features];
      features[idx] = value;
      return { ...prev, features };
    });
  };

  const removeFeature = (idx) => {
    setProduct((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== idx),
    }));
  };

  const moveFeature = (from, to) => {
    setProduct((prev) => {
      const features = [...prev.features];
      const [moved] = features.splice(from, 1);
      features.splice(to, 0, moved);
      return { ...prev, features };
    });
  };

  // Step validation
  const validateStep = () => {
    switch (step) {
      case 0:
        return product.name && product.description;
      case 1:
        return product.price;
      case 2:
        // Card customization step - no required fields, all optional
        return true;
      case 3:
        // Options step - no required fields, all optional
        return true;
      case 4:
        // Review step - no validation needed
        return true;
      default:
        return false;
    }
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

    // Simply keep all options that have a label - don't be too aggressive with filtering
    if (Array.isArray(cleaned.options)) {
      cleaned.options = cleaned.options.filter((opt) => {
        // Only remove if completely empty or no label
        if (!opt || !opt.label || opt.label.trim() === "") {
          return false;
        }

        // Ensure values is always an array
        if (!opt.values || !Array.isArray(opt.values)) {
          opt.values = [];
        }

        // For list and radio types, only remove if they have no values at all
        if (opt.type === "list" || opt.type === "radio") {
          const validValues = opt.values.filter(
            (v) => v && typeof v === "string" && v.trim() !== ""
          );
          if (validValues.length === 0) {
            return false;
          }
          opt.values = validValues;
        }

        return true;
      });
    }

    // Remove empty images
    if (Array.isArray(cleaned.images)) {
      cleaned.images = cleaned.images.filter((img) => img && img.url);
    }
    return cleaned;
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Save or Update product
  const handleSave = async () => {
    if (!validateStep()) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const cleaned = cleanProduct(product);

      if (productToEdit && productToEdit.id) {
        // Update existing document
        const productRef = doc(db, "products", productToEdit.id);
        await updateDoc(productRef, cleaned);
        setToast("تم تحديث باقة الحج بنجاح!");
      } else {
        // Create new document
        const finalProduct = {
          ...cleaned,
          createdAt: new Date().toISOString(),
        };
        await addDoc(collection(db, "products"), finalProduct);
        setToast("تم إضافة باقة الحج بنجاح!");
      }

      if (onSave) {
        onSave();
      }

      // Navigate to admin alhaj page after successful save
      setTimeout(() => {
        navigate("/admin/alhaj");
      }, 1500); // Wait 1.5 seconds to show the success toast
    } catch (e) {
      setError("فشل حفظ باقة الحج. يرجى المحاولة مرة أخرى.");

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
              idx === step ? "text-[hsl(173,100%,25%)]" : "text-gray-400"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border-2 ${
                idx === step
                  ? "border-[hsl(173,100%,25%)] bg-white"
                  : "border-gray-300 bg-gray-100"
              }`}
            >
              {idx + 1}
            </div>
            <div className="mt-2 text-xs whitespace-nowrap">{s}</div>
          </div>
          {idx < steps.length - 1 && (
            <div className="w-8 h-1 mx-2 bg-gray-200 rounded" />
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
              <label className="block mb-1 font-medium">اسم باقة الحج *</label>
              <input
                name="name"
                value={product.name}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                required
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">وصف باقة الحج *</label>
              <textarea
                name="description"
                value={product.description}
                onChange={handleChange}
                className="w-full p-2 border rounded min-h-[80px]"
                required
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">فئة الحج *</label>
              <select
                name="category"
                value={product.category}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                required
              >
                <option value="hajj_domestic">حج الداخل</option>
                <option value="hajj_international">حج الخارج</option>
              </select>
            </div>

            <div></div>
            {/* Images */}
            <div>
              <label className="block mb-1 font-medium">صور باقة الحج</label>
              <ImageUploader
                images={product.images}
                onUpload={handleImageUpload}
                onRemove={handleRemoveImage}
                onReorder={moveImage}
                uploading={uploading}
                multiple={true}
                label="اضغط أو اسحب الصور هنا للرفع"
                accept="image/*"
              />
              {product.images && product.images.length > 0 && (
                <div className="mt-4 space-y-4">
                  {product.images.map((img, idx) => (
                    <div
                      key={img.url || idx}
                      className="flex items-center gap-4 bg-gray-50 p-2 rounded"
                    >
                      <img
                        src={img.url}
                        alt={img.name || `صورة ${idx + 1}`}
                        className="w-16 h-16 object-cover rounded"
                      />
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-medium">
                          العرض (px):
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={2000}
                          className="w-20 p-1 border rounded"
                          value={img.width || ""}
                          onChange={(e) => {
                            const width = parseInt(e.target.value, 10) || "";
                            setProduct((prev) => {
                              const images = [...prev.images];
                              images[idx] = { ...images[idx], width };
                              return { ...prev, images };
                            });
                          }}
                        />
                        <label className="text-sm font-medium">
                          الارتفاع (px):
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={2000}
                          className="w-20 p-1 border rounded"
                          value={img.height || ""}
                          onChange={(e) => {
                            const height = parseInt(e.target.value, 10) || "";
                            setProduct((prev) => {
                              const images = [...prev.images];
                              images[idx] = { ...images[idx], height };
                              return { ...prev, images };
                            });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      case 1:
        return (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            {/* Badge Settings */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="showBadge"
                  checked={product.showBadge}
                  onChange={(e) =>
                    setProduct((prev) => ({
                      ...prev,
                      showBadge: e.target.checked,
                    }))
                  }
                  className="rounded"
                />
                <label htmlFor="showBadge" className="font-medium">
                  إظهار شارة على البطاقة
                </label>
              </div>
              {product.showBadge && (
                <div>
                  <label className="block mb-1 font-medium">نص الشارة</label>
                  <input
                    name="badge"
                    value={product.badge}
                    onChange={handleChange}
                    className="w-full p-2 border rounded"
                    placeholder="مثال: الأكثر طلباً، عرض خاص، جديد"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    سيظهر هذا النص كشارة على البطاقة
                  </p>
                </div>
              )}
            </div>

            {/* Features List */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="showFeatures"
                    checked={product.showFeatures}
                    onChange={(e) =>
                      setProduct((prev) => ({
                        ...prev,
                        showFeatures: e.target.checked,
                      }))
                    }
                    className="rounded"
                  />
                  <label htmlFor="showFeatures" className="font-medium">
                    إظهار قائمة المميزات
                  </label>
                </div>
                {product.showFeatures && (
                  <button
                    type="button"
                    onClick={addFeature}
                    className="bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-sm hover:bg-[hsl(173,100%,20%)]"
                  >
                    إضافة ميزة
                  </button>
                )}
              </div>

              {product.showFeatures && (
                <div className="space-y-3">
                  {product.features.length === 0 ? (
                    <p className="text-gray-500 text-sm">
                      لا توجد مميزات مضافة
                    </p>
                  ) : (
                    product.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => moveFeature(idx, idx - 1)}
                            disabled={idx === 0}
                            className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFeature(idx, idx + 1)}
                            disabled={idx === product.features.length - 1}
                            className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↓
                          </button>
                        </div>
                        <input
                          type="text"
                          value={feature}
                          onChange={(e) => updateFeature(idx, e.target.value)}
                          className="flex-1 p-2 border rounded"
                          placeholder="مثال: إقامة 5 ليالي في مكة المكرمة (فندق 3 نجوم)"
                        />
                        <button
                          type="button"
                          onClick={() => removeFeature(idx)}
                          className="text-red-500 hover:text-red-700 px-2 py-1"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Card Style */}
            <div className="border rounded-lg p-4">
              <label className="block mb-2 font-medium">نمط البطاقة</label>
              <div className="grid grid-cols-1 gap-3">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="cardStyle"
                    value="default"
                    checked={product.cardStyle === "default"}
                    onChange={handleChange}
                  />
                  <span>عادي</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="cardStyle"
                    value="featured"
                    checked={product.cardStyle === "featured"}
                    onChange={handleChange}
                  />
                  <span>مميز (مع إطار ملون)</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="cardStyle"
                    value="premium"
                    checked={product.cardStyle === "premium"}
                    onChange={handleChange}
                  />
                  <span>بريميوم (مع تأثيرات خاصة)</span>
                </label>
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div>
            <label className="block mb-1 font-medium">
              خيارات باقة الحج (سمات/متغيرات)
            </label>
            <div className="space-y-4">
              {product.options.map((opt, idx) => (
                <div
                  key={idx}
                  className="relative p-3 border rounded bg-gray-50"
                >
                  {/* Delete option button */}
                  <button
                    type="button"
                    className="absolute text-red-500 cursor-pointer top-2 left-2 hover:text-red-700"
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
                      className="flex-1 p-2 border rounded"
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
                  {(opt.type === "list" || opt.type === "radio") && (
                    <div className="space-y-2">
                      <p className="text-xs text-gray-500">
                        أضف القيم التي سيختار منها المستخدم.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {opt.values.map((v, vIdx) => (
                          <div
                            key={vIdx}
                            className="flex items-center gap-1 border rounded p-2 bg-white"
                          >
                            <input
                              type="text"
                              value={v}
                              onChange={(e) =>
                                updateOptionValue(idx, vIdx, e.target.value)
                              }
                              className="p-2 border rounded"
                              placeholder="قيمة"
                            />
                            <input
                              type="number"
                              value={opt.prices?.[vIdx] || ""}
                              onChange={(e) =>
                                updateOptionPrice(idx, vIdx, e.target.value)
                              }
                              className="p-2 border rounded w-20"
                              placeholder="سعر"
                            />
                            <span className="text-sm text-gray-500">ريال</span>
                            <button
                              type="button"
                              className="text-red-500 cursor-pointer"
                              onClick={() => removeOptionValue(idx, vIdx)}
                              title="حذف"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="px-2 bg-gray-200 rounded cursor-pointer"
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
                      className="w-full p-2 mt-2 border rounded"
                      placeholder="نص..."
                    />
                  )}
                  {opt.type === "number" && (
                    <input
                      type="number"
                      className="w-full p-2 mt-2 border rounded"
                      placeholder="رقم..."
                    />
                  )}
                  {opt.type === "date" && (
                    <input
                      type="date"
                      className="w-full p-2 mt-2 border rounded"
                      placeholder="تاريخ..."
                    />
                  )}
                  {opt.type === "time" && (
                    <input
                      type="time"
                      className="w-full p-2 mt-2 border rounded"
                      placeholder="وقت..."
                    />
                  )}
                  {opt.type === "image" && (
                    <ImageUploader
                      images={
                        opt.values && opt.values[0]
                          ? [{ url: opt.values[0] }]
                          : []
                      }
                      onUpload={(e) => handleOptionImageUpload(idx, e)}
                      onRemove={() => handleRemoveOptionImage(idx)}
                      uploading={uploading}
                      multiple={false}
                      label="ارفع صورة لهذا الخيار"
                      accept="image/*"
                    />
                  )}
                  {opt.type === "file" && (
                    <input
                      type="file"
                      className="w-full p-2 mt-2 border rounded"
                      disabled
                    />
                  )}
                </div>
              ))}
              <button
                type="button"
                className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded hover:bg-[hsl(173,100%,20%)]"
                onClick={addOption}
              >
                إضافة خيار
              </button>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="p-4 mb-6 rounded-lg shadow bg-gray-50">
            <div className="flex gap-4">
              {product.images[0] && (
                <img
                  src={product.images[0].url}
                  alt="preview"
                  className="object-cover w-24 h-24 rounded"
                />
              )}
              <div>
                <div className="text-lg font-bold text-[hsl(173,100%,25%)]">
                  {product.name || "اسم باقة الحج"}
                </div>
                <div className="text-gray-600">
                  {product.description || "وصف باقة الحج..."}
                </div>
                <div className="text-[hsl(173,100%,25%)] font-bold mt-2">
                  {product.price ? `${product.price} ريال` : "السعر"}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  الفئة:{" "}
                  {product.category === "hajj_domestic"
                    ? "حج الداخل"
                    : "حج الخارج"}
                </div>
              </div>
            </div>

            {/* Card Customization Review */}
            <div className="pt-4 mt-4 border-t border-gray-200">
              <h4 className="mb-3 text-lg font-bold text-gray-800">
                تخصيص البطاقة
              </h4>

              {/* Badge */}
              {product.showBadge && product.badge && (
                <div className="mb-2">
                  <span className="text-sm text-gray-600">الشارة:</span>
                  <span className="bg-red-500 text-white px-2 py-1 rounded text-sm mr-2">
                    {product.badge}
                  </span>
                </div>
              )}

              {/* Card Style */}
              <div className="mb-2">
                <span className="text-sm text-gray-600">نمط البطاقة:</span>
                <span className="text-sm font-medium mr-2">
                  {product.cardStyle === "featured"
                    ? "مميز"
                    : product.cardStyle === "premium"
                    ? "بريميوم"
                    : "عادي"}
                </span>
              </div>

              {/* Features */}
              {product.showFeatures &&
                product.features &&
                product.features.length > 0 && (
                  <div className="mb-2">
                    <span className="text-sm text-gray-600">
                      المميزات ({product.features.length}):
                    </span>
                    <ul className="mt-1 space-y-1">
                      {product.features.map((feature, index) => (
                        <li
                          key={index}
                          className="text-sm text-gray-700 flex items-start gap-2"
                        >
                          <i className="fas fa-check text-[hsl(173,100%,25%)] mt-1 flex-shrink-0"></i>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>

            {/* Review Options */}
            {product.options.length > 0 && (
              <div className="pt-4 mt-4 border-t border-gray-200">
                <h4 className="mb-3 text-lg font-bold text-gray-800">
                  الخيارات المضافة
                </h4>
                <div className="space-y-4">
                  {product.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-bold text-gray-900">
                          {opt.label}
                          {opt.required && (
                            <span className="text-red-500 ml-1.5">*</span>
                          )}
                        </div>
                        <span className="bg-gray-100 text-gray-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                          {optionTypes.find((t) => t.value === opt.type)
                            ?.label || opt.type}
                        </span>
                      </div>
                      {opt.values &&
                        opt.values.length > 0 &&
                        (opt.type === "list" || opt.type === "radio") && (
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                            {opt.values.map(
                              (val, vIdx) =>
                                val && (
                                  <span
                                    key={vIdx}
                                    className="px-3 py-1 text-sm font-medium text-[hsl(173,100%,25%)] bg-green-100 rounded-full"
                                  >
                                    {val}
                                  </span>
                                )
                            )}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Toast Message */}
      {toast && (
        <div className="fixed z-50 px-6 py-3 text-white transition-all duration-300 bg-green-500 rounded shadow-lg top-8 right-8">
          {toast}
        </div>
      )}
      <div className="flex flex-col items-center min-h-screen py-8 bg-gray-100">
        <div className="w-full max-w-2xl p-8 bg-white rounded-lg shadow-lg">
          {/* TEMP: Show login status for debugging */}
          <div className="mb-4 text-sm text-blue-700">{loginStatus}</div>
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
                  className="px-6 py-2 bg-gray-200 rounded cursor-pointer"
                  onClick={() => setStep(step - 1)}
                >
                  رجوع
                </button>
              )}
              {step < steps.length - 1 && (
                <button
                  type="submit"
                  className="cursor-pointer px-6 py-2 rounded bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,20%)]"
                >
                  التالي
                </button>
              )}
              {step === steps.length - 1 && (
                <button
                  type="button"
                  className="cursor-pointer px-6 py-2 rounded bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,20%)]"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "جاري الحفظ..." : "حفظ باقة الحج"}
                </button>
              )}
            </div>
            {error && (
              <div className="mt-4 text-center text-red-600">{error}</div>
            )}
          </form>
        </div>
      </div>
    </>
  );
};

export default AdminHajjStepperForm;
