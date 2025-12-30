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

const REQUIRED_FIELDS = {
  international: [
    { label: "عنوان البرنامج", type: "text", required: false, options: [] },
    { label: "تاريخ السفر", type: "date", required: true, options: [] },
    { label: "مدة البرنامج", type: "number", required: true, options: [] },
    {
      label: "وجهة السفر",
      type: "select",
      required: true,
      options: [
        { label: "الرياض", extra: 0 },
        { label: "جدة", extra: 0 },
        { label: "الدمام", extra: 0 },
        { label: "الخبر", extra: 0 },
        { label: "أخرى", extra: 0 },
      ],
      hasOtherOption: true,
    },
    { label: "الفترة الملكية", type: "number", required: false, options: [] },
    {
      label: "متعلقة لبرنامج",
      type: "select",
      required: true,
      options: [
        { label: "برنامج كامل", extra: 0 },
        { label: "برنامج جزئي", extra: 0 },
        { label: "برنامج مرن", extra: 0 },
      ],
    },
    { label: "الفترة المدنية", type: "number", required: true, options: [] },
    { label: "الغرفة الرباعية", type: "number", required: false, options: [] },
    { label: "فندق مكة المكرمة", type: "text", required: false, options: [] },
    { label: "الغرفة الثلاثية", type: "number", required: false, options: [] },
    {
      label: "فندق المدينة المنورة",
      type: "text",
      required: false,
      options: [],
    },
    { label: "الغرفة الثنائية", type: "number", required: false, options: [] },
    { label: "الغرفة الفردية", type: "number", required: false, options: [] },
    {
      label: "تكلفة الطفل (2-12 سنة)",
      type: "number",
      required: false,
      options: [],
    },
    {
      label: "تكلفة الرضيع (الكل شي)",
      type: "number",
      required: false,
      options: [],
    },
  ],
  domestic: [
    { label: "اسم المعتمر", type: "text", required: true, options: [] },
    {
      label: "صورة واضحة من جواز السفر",
      type: "image",
      required: true,
      options: [],
    },
    { label: "صورة شخصية واضحة", type: "image", required: true, options: [] },
    {
      label: "نوع الحجز",
      type: "radio",
      required: true,
      options: [
        { label: "غرفة رباعية", extra: 0 },
        { label: "غرفة ثلاثية", extra: 175 },
        { label: "غرفة ثنائية", extra: 450 },
        { label: "غرفة فردية", extra: 1350 },
      ],
    },
    {
      label: "هل يرافقك أطفال في الرحلة ؟",
      type: "radio",
      required: true,
      options: [
        { label: "لا يرافقني طفل", extra: 0 },
        { label: "نعم معي رضيع أقل من سنتين", extra: 750 },
        {
          label: "نعم معي طفل أكبر من سنتين لا يحتاج سرير أو مقعد باص",
          extra: 1250,
        },
      ],
    },
  ],
  flexible: [
    { label: "اسم المعتمر", type: "text", required: true, options: [] },
    {
      label: "رقم الجوال",
      type: "tel",
      required: true,
      options: [],
    },
    {
      label: "صورة من جواز السفر",
      type: "image",
      required: false,
      options: [],
    },
    {
      label: "نوع الغرفة",
      type: "select",
      required: false,
      options: [
        { label: "غرفة رباعية", extra: 0 },
        { label: "غرفة ثلاثية", extra: 0 },
        { label: "غرفة ثنائية", extra: 0 },
        { label: "غرفة فردية", extra: 0 },
      ],
    },
  ],
};

const AdminTripBookingFormFields = () => {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("international"); // "international", "domestic", or "flexible"

  useEffect(() => {
    loadFieldsForCategory(selectedCategory);
  }, [selectedCategory]);

  // Auto-hide success message after 10 seconds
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
      const formKey = `trip-${category}`;
      const fields = await getFormFields(formKey);

      let fieldsArray = fields || [];

      if (fieldsArray.length === 0) {

        // Initialize with required fields for each category independently
        fieldsArray = [...(REQUIRED_FIELDS[category] || [])];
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
      const formKey = `trip-${selectedCategory}`;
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
          إدارة حقول نموذج حجز الباقة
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
            <option value="international">عمرة الخارج</option>
            <option value="domestic">عمرة الداخل</option>
            <option value="flexible">عمرة مرنة</option>
          </select>
        </div>
      </div>
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-blue-800 font-medium">
          <strong>الفئة المحددة:</strong>{" "}
          {selectedCategory === "international" ? "عمرة الخارج" : "عمرة الداخل"}
        </p>
        <p className="text-blue-600 text-sm mt-1">
          يمكنك إدارة حقول مختلفة لكل فئة من فئات العمرة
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
          <div className="flex gap-4 items-center mb-4">
            <button
              className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded cursor-pointer"
              onClick={addField}
            >
              + إضافة حقل جديد
            </button>
            {fields.length === 0 && (
              <button
                className="bg-green-600 text-white px-6 py-2 rounded cursor-pointer hover:bg-green-700"
                onClick={async () => {
                  try {
                    const defaultFields = [
                      ...(REQUIRED_FIELDS[selectedCategory] || []),
                    ];
                    setFields(defaultFields);
                    await handleSave();
                  } catch (err) {

                  }
                }}
              >
                🚀 تحميل الحقول الافتراضية
              </button>
            )}
          </div>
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

export default AdminTripBookingFormFields;
