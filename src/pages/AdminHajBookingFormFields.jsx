import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import { getFormFields, setFormFields } from "../services/formFieldsApi";

const FIELD_TYPES = [
  { value: "text", label: "نص" },
  { value: "tel", label: "رقم الجوال" },
  { value: "email", label: "البريد الإلكتروني" },
  { value: "date", label: "تاريخ" },
  { value: "textarea", label: "نص طويل" },
  { value: "image", label: "صورة" },
  { value: "radio", label: "اختيار واحد (راديو)" },
  { value: "select", label: "قائمة منسدلة" },
  { value: "checkbox", label: "قائمة اختيارات متعددة" },
];

const defaultField = {
  label: "",
  type: "text",
  required: false,
  placeholder: "",
  options: [], // for radio/select/checkbox
  hasOtherOption: false, // for checkbox fields
};

const REQUIRED_FIELDS = [
  { label: "اسم الحاج", type: "text", required: true, options: [] },
  { label: "رقم الجوال", type: "tel", required: true, options: [] },
  { label: "تاريخ السفر المطلوب", type: "date", required: true, options: [] },
  {
    label: "عدد البالغين",
    type: "text",
    required: true,
    placeholder: "عدد البالغين (فوق 11 سنة)",
    options: [],
  },
  {
    label: "عدد الاطفال",
    type: "text",
    required: true,
    placeholder: "عدد الاطفال ( من 2-11) سنة",
    options: [],
  },
  {
    label: "عدد الرضع",
    type: "text",
    required: true,
    placeholder: "عدد الرضع ( من (0-2) سنة",
    options: [],
  },
  {
    label: "مدة الفترة المدنية",
    type: "text",
    required: true,
    placeholder: "اكتب مدة الفترة المدنية",
    options: [],
  },
  {
    label: "مدة الفترة المكيه",
    type: "text",
    required: true,
    placeholder: "مدة الفترة المكية",
    options: [],
  },
  {
    label: "مدة البرنامج",
    type: "text",
    required: true,
    placeholder: "مدة فترة البرنامج",
    options: [],
  },
  { label: "صورة من جواز السفر", type: "image", required: true, options: [] },
  {
    label: "إختر الخدمات المطلوبة",
    type: "checkbox",
    required: false,
    options: [],
  },
  {
    label: "إختر الفنادق المطلوبة",
    type: "checkbox",
    required: false,
    options: [],
  },
  {
    label:
      "هل لديك ملاحظات إضافية على البرنامج أو مقترحات تساعدنا على تحسين الخدمة؟",
    type: "textarea",
    required: false,
    options: [],
  },
];

const AdminHajBookingFormFields = () => {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("hajj_domestic"); // "hajj_domestic" or "hajj_international"

  useEffect(() => {
    loadFieldsForCategory(selectedCategory);
  }, [selectedCategory]);

  // Auto-hide success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess("");
      }, 3000); // 3 seconds

      return () => clearTimeout(timer);
    }
  }, [success]);

  const loadFieldsForCategory = async (category) => {
    setLoading(true);
    try {
      // Map category to correct form key
      let formKey;
      if (category === "hajj_domestic") {
        formKey = "hajj-domestic";
      } else if (category === "hajj_international") {
        formKey = "hajj-international";
      } else {
        formKey = `hajj-${category}`;
      }

      const fields = await getFormFields(formKey);
      let fieldsArray = fields || [];

      if (fieldsArray.length === 0) {
        // Only add required fields if no fields exist at all
        fieldsArray = [...REQUIRED_FIELDS];
        await setFormFields(formKey, { fields: fieldsArray });
      }

      setFields(fieldsArray);
    } catch (error) {
      setError("حدث خطأ في تحميل الحقول");
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (idx, key, value) => {
    setFields((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx] };
      updated[idx][key] = value;
      if (
        key === "type" &&
        (value === "radio" || value === "select" || value === "checkbox")
      ) {
        updated[idx].options = [{ label: "", extra: 0 }];
        updated[idx].hasOtherOption = false; // Reset other option when changing type
      }
      if (
        key === "type" &&
        (value === "text" ||
          value === "image" ||
          value === "tel" ||
          value === "email" ||
          value === "date" ||
          value === "textarea")
      ) {
        updated[idx].options = [];
        updated[idx].hasOtherOption = false; // Reset other option for non-option fields
      }
      return updated;
    });
  };

  const handleOptionChange = (fidx, oidx, key, value) => {
    setFields((prev) => {
      const updated = [...prev];
      updated[fidx].options[oidx][key] = value;
      return updated;
    });
  };

  const addField = () =>
    setFields((prev) => [...prev, JSON.parse(JSON.stringify(defaultField))]);
  const removeField = (idx) =>
    setFields((prev) => prev.filter((_, i) => i !== idx));
  const moveField = (idx, dir) => {
    setFields((prev) => {
      const updated = [...prev];
      const [removed] = updated.splice(idx, 1);
      updated.splice(idx + dir, 0, removed);
      return updated;
    });
  };
  const addOption = (fidx) =>
    setFields((prev) => {
      const updated = [...prev];
      updated[fidx] = {
        ...updated[fidx],
        options: [...(updated[fidx].options || [])],
      };
      updated[fidx].options.push({ label: "", extra: 0 });
      return updated;
    });
  const removeOption = (fidx, oidx) =>
    setFields((prev) => {
      const updated = [...prev];
      updated[fidx] = {
        ...updated[fidx],
        options: [...(updated[fidx].options || [])],
      };
      updated[fidx].options.splice(oidx, 1);
      return updated;
    });

  const renderFieldPreview = (field) => {
    switch (field.type) {
      case "text":
        return (
          <input
            type="text"
            className="border p-2 rounded w-full"
            placeholder={field.placeholder || "نص"}
            disabled
          />
        );
      case "tel":
        return (
          <input
            type="tel"
            className="border p-2 rounded w-full"
            placeholder={field.placeholder || "05xxxxxxxx"}
            disabled
          />
        );
      case "email":
        return (
          <input
            type="email"
            className="border p-2 rounded w-full"
            placeholder={field.placeholder || "example@email.com"}
            disabled
          />
        );
      case "date":
        return (
          <input type="date" className="border p-2 rounded w-full" disabled />
        );
      case "textarea":
        return (
          <textarea
            className="border p-2 rounded w-full h-20"
            placeholder={field.placeholder || "نص طويل..."}
            disabled
          />
        );
      case "image":
        return (
          <ImageUploader
            images={[]}
            onUpload={() => {}}
            onRemove={() => {}}
            onReorder={() => {}}
            uploading={false}
            multiple={false}
            label="اضغط لرفع صورة"
            accept="image/*"
          />
        );
      case "radio":
        return (
          <div className="space-y-2">
            {field.options?.map((opt, idx) => (
              <label key={idx} className="flex items-center gap-2">
                <input type="radio" name={`preview-${field.label}`} disabled />
                <span className="text-sm">{opt.label || "خيار"}</span>
                {opt.extra > 0 && (
                  <span className="text-xs text-gray-500">
                    (+{opt.extra} ر.س)
                  </span>
                )}
              </label>
            ))}
          </div>
        );
      case "select":
        return (
          <select className="border p-2 rounded w-full" disabled>
            <option>اختر...</option>
            {field.options?.map((opt, idx) => (
              <option key={idx} value={opt.label}>
                {opt.label} {opt.extra > 0 && `(+${opt.extra} ر.س)`}
              </option>
            ))}
          </select>
        );
      case "checkbox":
        return (
          <div className="space-y-2">
            {field.options?.map((opt, idx) => (
              <label key={idx} className="flex items-center gap-2">
                <input type="checkbox" disabled />
                <span className="text-sm">{opt.label || "خيار"}</span>
                {opt.extra > 0 && (
                  <span className="text-xs text-gray-500">
                    (+{opt.extra} ر.س)
                  </span>
                )}
              </label>
            ))}
            {field.hasOtherOption && (
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled />
                  <span className="text-sm">أخرى:</span>
                </label>
                <input
                  type="text"
                  className="border p-1 rounded w-full text-xs"
                  placeholder="اكتب هنا..."
                  disabled
                />
              </div>
            )}
          </div>
        );
      default:
        return (
          <input
            type="text"
            className="border p-2 rounded w-full"
            placeholder="نص"
            disabled
          />
        );
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      // Map category to correct form key
      let formKey;
      if (selectedCategory === "hajj_domestic") {
        formKey = "hajj-domestic";
      } else if (selectedCategory === "hajj_international") {
        formKey = "hajj-international";
      } else {
        formKey = `hajj-${selectedCategory}`;
      }

      await setFormFields(formKey, { fields });
      setSuccess("تم الحفظ بنجاح");
    } catch {
      setError("حدث خطأ في الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
          إدارة حقول نموذج حجز الحج
        </h1>
        <div className="flex items-center gap-4">
          <label className="text-lg font-semibold text-gray-700">
            اختر الفئة:
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 text-lg font-medium focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
          >
            <option value="hajj_domestic">حج الداخل</option>
            <option value="hajj_international">حج الخارج</option>
          </select>
        </div>
      </div>
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-blue-800 font-medium">
          <strong>الفئة المحددة:</strong>{" "}
          {selectedCategory === "hajj_domestic" ? "حج الداخل" : "حج الخارج"}
        </p>
        <p className="text-blue-600 text-sm mt-1">
          يمكنك إدارة حقول مختلفة لكل فئة من فئات الحج
        </p>
      </div>

      {loading ? (
        <div className="text-center py-20">جاري التحميل...</div>
      ) : (
        <div>
          {fields.map((field, idx) => (
            <div key={idx} className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
                <div className="lg:col-span-2">
                  <div className="flex gap-2 mb-2">
                    <input
                      className="border p-2 rounded flex-1"
                      placeholder="اسم الحقل (مثال: رقم الجوال)"
                      value={field.label}
                      onChange={(e) =>
                        handleFieldChange(idx, "label", e.target.value)
                      }
                    />
                    <select
                      className="border p-2 rounded"
                      value={field.type}
                      onChange={(e) =>
                        handleFieldChange(idx, "type", e.target.value)
                      }
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) =>
                          handleFieldChange(idx, "required", e.target.checked)
                        }
                      />
                      <span>إجباري</span>
                    </label>
                  </div>
                  {(field.type === "text" ||
                    field.type === "tel" ||
                    field.type === "email" ||
                    field.type === "textarea") && (
                    <div className="mb-2">
                      <input
                        className="border p-2 rounded w-full"
                        placeholder="النص التوضيحي (اختياري)"
                        value={field.placeholder || ""}
                        onChange={(e) =>
                          handleFieldChange(idx, "placeholder", e.target.value)
                        }
                      />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      className="text-red-600 font-bold cursor-pointer px-3 py-1 border border-red-600 rounded hover:bg-red-50"
                      onClick={() => removeField(idx)}
                    >
                      حذف
                    </button>
                    {idx > 0 && (
                      <button
                        className="text-gray-500 cursor-pointer px-3 py-1 border border-gray-300 rounded hover:bg-gray-50"
                        onClick={() => moveField(idx, -1)}
                      >
                        ↑
                      </button>
                    )}
                    {idx < fields.length - 1 && (
                      <button
                        className="text-gray-500 cursor-pointer px-3 py-1 border border-gray-300 rounded hover:bg-gray-50"
                        onClick={() => moveField(idx, 1)}
                      >
                        ↓
                      </button>
                    )}
                  </div>
                </div>
                <div className="lg:col-span-1">
                  <div className="text-sm font-semibold text-gray-600 mb-2">
                    معاينة الحقل:
                  </div>
                  {renderFieldPreview(field)}
                </div>
              </div>

              {(field.type === "radio" ||
                field.type === "select" ||
                field.type === "checkbox") && (
                <div className="border-t pt-4">
                  <div className="mb-3 font-semibold text-gray-700">
                    الخيارات:
                  </div>
                  {field.type === "checkbox" && (
                    <div className="mb-3">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={field.hasOtherOption || false}
                          onChange={(e) =>
                            handleFieldChange(
                              idx,
                              "hasOtherOption",
                              e.target.checked
                            )
                          }
                        />
                        <span className="text-sm font-medium">
                          إضافة خيار "أخرى" مع حقل نص
                        </span>
                      </label>
                    </div>
                  )}
                  {field.options.map((opt, oidx) => (
                    <div key={oidx} className="flex gap-2 mb-2">
                      <input
                        className="border p-2 rounded flex-1"
                        placeholder="اسم الخيار"
                        value={opt.label}
                        onChange={(e) =>
                          handleOptionChange(idx, oidx, "label", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        className="border p-2 rounded w-32"
                        placeholder="سعر إضافي (ر.س)"
                        value={opt.extra}
                        onChange={(e) =>
                          handleOptionChange(
                            idx,
                            oidx,
                            "extra",
                            Number(e.target.value)
                          )
                        }
                      />
                      <button
                        className="text-red-600 font-bold cursor-pointer px-3 py-1 border border-red-600 rounded hover:bg-red-50"
                        onClick={() => removeOption(idx, oidx)}
                      >
                        حذف
                      </button>
                    </div>
                  ))}
                  <button
                    className="text-[hsl(173,100%,25%)] font-bold cursor-pointer px-3 py-1 border border-[hsl(173,100%,25%)] rounded hover:bg-[hsl(173,100%,25%)] hover:text-white transition-colors"
                    onClick={() => addOption(idx)}
                  >
                    + خيار جديد
                  </button>
                </div>
              )}
            </div>
          ))}
          <button
            className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded mb-6 cursor-pointer"
            onClick={addField}
          >
            + إضافة حقل جديد
          </button>
          <div className="flex gap-4 items-center">
            <button
              className="bg-blue-600 text-white px-8 py-3 rounded text-lg font-bold cursor-pointer"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
            </button>
            {success && (
              <span className="text-green-600 font-bold">{success}</span>
            )}
            {error && <span className="text-red-600 font-bold">{error}</span>}
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminHajBookingFormFields;
