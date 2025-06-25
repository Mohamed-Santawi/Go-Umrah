import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import { collection, addDoc, updateDoc, doc, getDocs } from "firebase/firestore";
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

const categoriesList = ["عمرة كاملة", "عمرة ترانزيت", "عمرة مرنة"];

const steps = [
  "معلومات أساسية",
  "التسعير والمخزون",
  "الخيارات والمتغيرات",
  "مراجعة وحفظ",
];

const AdminProductStepperForm = ({ onClose, onSave, productToEdit }) => {
  const [step, setStep] = useState(0);
  const [product, setProduct] = useState(defaultProduct);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef();
  const navigate = useNavigate();
  const [loginStatus, setLoginStatus] = useState("");
  const [toast, setToast] = useState("");
  const [tripCategories, setTripCategories] = useState([]);

  // Fetch trip categories from Firebase
  useEffect(() => {
    const fetchTripCategories = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "categories"));
        const categoriesData = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          slug: doc.data().slug,
          name: doc.data().name,
        }));
        setTripCategories(categoriesData);
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };

    fetchTripCategories();
  }, []);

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
      setProduct(defaultProduct);
    }
  }, [productToEdit]);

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
  // Main product image upload logic (same as before)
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
      // You may want to store the ref for option images for full cleanup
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
        } else if (value === "image") {
          newOptions[idx].values = []; // Empty for image upload
        } else {
          // For text, number, date, time, file - no predefined values needed
          newOptions[idx].values = [];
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
  const addOptionValue = (idx) => {
    setProduct((prev) => {
      const newOptions = [...prev.options];
      const newValues = [...newOptions[idx].values, ""];
      newOptions[idx] = { ...newOptions[idx], values: newValues };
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
      const newOptions = [...prev.options];
      const newValues = newOptions[idx].values.filter((_, i) => i !== vIdx);
      newOptions[idx] = { ...newOptions[idx], values: newValues };
      return { ...prev, options: newOptions };
    });
  };

  // Step validation
  const validateStep = () => {
    if (step === 0) {
      if (!product.name || !product.description) {
        setError("الاسم والوصف مطلوبان.");
        return false;
      }
      if (!product.tripType) {
        setError("نوع الرحلة مطلوب.");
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
    console.log("cleanProduct - original options:", cleaned.options);

    // Remove empty optional fields
    if (!cleaned.sku) delete cleaned.sku;
    if (!cleaned.inventory) delete cleaned.inventory;
    if (!cleaned.status) delete cleaned.status;
    if (!cleaned.tags) delete cleaned.tags;
    if (!cleaned.salePrice) delete cleaned.salePrice;

    // Clean options but don't remove valid ones
    if (Array.isArray(cleaned.options)) {
      cleaned.options = cleaned.options.filter((opt) => {
        console.log("Checking option:", opt);
        
        // Must have a label
        if (!opt || !opt.label || opt.label.trim() === "") {
          console.log("Removing option - no label");
          return false;
        }
        
        // For list and radio types, ensure there's at least one non-empty value
        if (opt.type === "list" || opt.type === "radio") {
          if (!opt.values || !Array.isArray(opt.values)) {
            opt.values = [];
          }
          const validValues = opt.values.filter((v) => v && typeof v === 'string' && v.trim() !== "");
          console.log("Valid values for", opt.label, ":", validValues);
          if (validValues.length === 0) {
            console.log("Removing option - no valid values for list/radio");
            return false;
          }
          opt.values = validValues; // Keep only the valid values
        } else {
          // For other types (text, number, date, time, file, image), ensure values is an array
          if (!opt.values || !Array.isArray(opt.values)) {
            opt.values = [];
          }
          // For image type, filter out empty values
          if (opt.type === "image") {
            opt.values = opt.values.filter((v) => v && typeof v === 'string' && v.trim() !== "");
          }
          // For text, number, date, time, file - they don't need values array content
        }
        
        console.log("Keeping option:", opt.label, "with type:", opt.type);
        return true;
      });
    }

    console.log("cleanProduct - final options:", cleaned.options);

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
        setToast("تم تحديث المنتج بنجاح!");
      } else {
        // Create new document
        const finalProduct = { ...cleaned, createdAt: new Date() };
        await addDoc(collection(db, "products"), finalProduct);
        setToast("تم إضافة المنتج بنجاح!");
      }

      if (onSave) {
        onSave();
      }

      // Navigate to admin products page after successful save
      setTimeout(() => {
        navigate("/admin/products");
      }, 1500); // Wait 1.5 seconds to show the success toast

    } catch (e) {
      setError("فشل حفظ المنتج. يرجى المحاولة مرة أخرى.");
      console.error("Firestore save error:", e);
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
              <label className="block mb-1 font-medium">نوع الرحلة *</label>
              <select
                name="tripType"
                value={product.tripType}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                required
              >
                <option value="">اختر نوع الرحلة</option>
                {tripCategories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div></div>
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
            <div></div>
            {/* Images */}
            <div>
              <label className="block mb-1 font-medium">صور المنتج</label>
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
          <div>
            <label className="block mb-1 font-medium">
              خيارات المنتج (سمات/متغيرات)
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
                          <div key={vIdx} className="flex items-center gap-1">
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
                className="bg-[#0c8a4d] cursor-pointer text-white px-4 py-2 rounded hover:bg-green-800"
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
                                      className="px-3 py-1 text-sm font-medium text-green-800 bg-green-100 rounded-full"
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
            <div className="mb-4 text-gray-700">
              راجع جميع البيانات ثم اضغط حفظ لإضافة المنتج.
            </div>

            {saving ? (
              <div className="text-blue-600">جاري الحفظ...</div>
            ) : (
              <button
                type="button"
                className="bg-[#0c8a4d] text-white cursor-pointer px-6 py-3 rounded hover:bg-green-800"
                onClick={handleSave}
                disabled={saving}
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
                  className="cursor-pointer px-6 py-2 rounded bg-[#0c8a4d] text-white hover:bg-green-800"
                >
                  التالي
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

export default AdminProductStepperForm;
