import React, { useState, useEffect } from "react";
import ImageUploader from "./ImageUploader";
import { getFormFields } from "../services/formFieldsApi";

const TripBookingForm = ({ open, onClose, product, onSubmit }) => {
  const [fields, setFields] = useState([]);
  const [values, setValues] = useState({});
  const [images, setImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    console.log("🔍 TripBookingForm - Starting to load fields...");

    getFormFields("trip")
      .then((fields) => {
        console.log("📊 TripBookingForm - Raw fields data:", fields);
        console.log(
          "📊 TripBookingForm - Fields array length:",
          fields?.length
        );
        console.log("📊 TripBookingForm - Fields array:", fields);

        if (!fields || fields.length === 0) {
          console.warn(
            "⚠️ TripBookingForm - No fields loaded from getFormFields('trip')"
          );
          // Show message to user that form is not configured
          alert("النموذج غير مُعد بعد. الرجاء التواصل مع الإدارة.");
          setLoading(false);
          return;
        }

        setFields(fields || []);

        // Set default values
        const initial = {};
        (fields || []).forEach((f, index) => {
          console.log(`🔧 TripBookingForm - Processing field ${index}:`, f);
          console.log(
            `🔧 TripBookingForm - Field type: ${f.type}, Label: ${f.label}`
          );

          if (f.type === "radio" || f.type === "select") {
            initial[f.label] = "";
          } else if (f.type === "checkbox") {
            initial[f.label] = [];
            if (f.hasOtherOption) {
              initial[`${f.label}_other`] = false;
              initial[`${f.label}_other_text`] = "";
            }
          } else {
            initial[f.label] = "";
          }
        });
        console.log("📊 TripBookingForm - Initial values object:", initial);
        setValues(initial);
        setImages({});
        setLoading(false);
      })
      .catch((error) => {
        console.error("❌ TripBookingForm - Error loading fields:", error);
        alert("حدث خطأ في تحميل النموذج. الرجاء المحاولة مرة أخرى.");
        setLoading(false);
      });
  }, [open]);

  if (!open) return null;

  // Calculate final price
  let finalPrice = Number(product.salePrice || product.price || 0);
  fields.forEach((f) => {
    if ((f.type === "radio" || f.type === "select") && f.options?.length) {
      const selected = f.options.find((opt) => opt.label === values[f.label]);
      if (selected && selected.extra) finalPrice += Number(selected.extra);
    }
    if (f.type === "checkbox" && f.options?.length) {
      const selectedValues = values[f.label] || [];
      selectedValues.forEach((selectedLabel) => {
        const selected = f.options.find((opt) => opt.label === selectedLabel);
        if (selected && selected.extra) finalPrice += Number(selected.extra);
      });
    }
  });

  const handleChange = (label, value) => {
    setValues((prev) => ({ ...prev, [label]: value }));
  };

  const handleImageUpload = (label, e) => {
    const files = Array.from(e.target.files);
    setImages((prev) => ({
      ...prev,
      [label]: files.map((file) => ({ url: URL.createObjectURL(file), file })),
    }));
  };

  const handleImageRemove = (label, idx) => {
    setImages((prev) => ({
      ...prev,
      [label]: prev[label].filter((_, i) => i !== idx),
    }));
  };

  const validate = () => {
    for (const f of fields) {
      if (f.required) {
        if (f.type === "image") {
          if (!images[f.label] || images[f.label].length === 0)
            return `يرجى رفع ${f.label}`;
        } else if (f.type === "checkbox") {
          const selectedValues = values[f.label] || [];
          const hasOtherSelected = values[`${f.label}_other`] || false;
          const hasOtherText = values[`${f.label}_other_text`]?.trim() || "";

          if (selectedValues.length === 0 && !hasOtherSelected) {
            return `يرجى اختيار ${f.label}`;
          }
          if (hasOtherSelected && !hasOtherText) {
            return `يرجى كتابة النص في خيار "أخرى" لـ ${f.label}`;
          }
        } else if (
          !values[f.label] ||
          values[f.label].toString().trim() === ""
        ) {
          return `يرجى إدخال ${f.label}`;
        }
      }
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const errMsg = validate();
    if (errMsg) return setError(errMsg);
    setSubmitting(true);
    try {
      await onSubmit({
        fields,
        values,
        images,
        finalPrice,
        productId: product.id,
        productName: product.name,
        productBasePrice: product.salePrice || product.price,
        product,
      });
      setSubmitting(false);
      onClose();
    } catch {
      setError("حدث خطأ أثناء إرسال الطلب. حاول مرة أخرى.");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 w-full h-full z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-lg p-6 relative max-h-[90vh] flex flex-col">
        <button
          className="absolute top-3 left-3 cursor-pointer text-gray-500 hover:text-red-600 text-2xl"
          onClick={onClose}
          disabled={submitting}
        >
          ×
        </button>
        <h2 className="text-2xl font-bold mb-6 text-center text-[hsl(173,100%,25%)]">
          حجز الباقة: {product.name}
        </h2>
        {loading ? (
          <div className="text-center py-10">جاري التحميل...</div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 overflow-y-auto flex-1 pr-2"
          >
            {console.log(
              "🎨 TripBookingForm - About to render fields:",
              fields
            )}
            {console.log("🎨 TripBookingForm - Fields count:", fields?.length)}
            {console.log("🎨 TripBookingForm - Values state:", values)}

            {/* Original form fields */}
            {fields.map((f, idx) => {
              console.log(`🎨 TripBookingForm - Rendering field ${idx}:`, f);
              console.log(
                `🎨 TripBookingForm - Field type: ${f.type}, Label: ${f.label}`
              );

              return (
                <div key={idx}>
                  {(f.type === "text" ||
                    f.type === "tel" ||
                    f.type === "email") && (
                    <div>
                      <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                        {f.label}{" "}
                        {f.required && <span className="text-red-500">*</span>}
                      </label>
                      <input
                        type={f.type}
                        className="w-[98%] p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                        placeholder={f.placeholder || f.label}
                        value={values[f.label] || ""}
                        onChange={(e) => handleChange(f.label, e.target.value)}
                        required={f.required}
                      />
                    </div>
                  )}
                  {f.type === "date" && (
                    <div>
                      <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                        {f.label}{" "}
                        {f.required && <span className="text-red-500">*</span>}
                      </label>
                      <input
                        type="date"
                        className="w-[98%] p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                        value={values[f.label] || ""}
                        onChange={(e) => handleChange(f.label, e.target.value)}
                        required={f.required}
                      />
                    </div>
                  )}
                  {f.type === "textarea" && (
                    <div>
                      <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                        {f.label}{" "}
                        {f.required && <span className="text-red-500">*</span>}
                      </label>
                      <textarea
                        className="w-[98%] p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none h-24"
                        placeholder={f.placeholder || f.label}
                        value={values[f.label] || ""}
                        onChange={(e) => handleChange(f.label, e.target.value)}
                        required={f.required}
                      />
                    </div>
                  )}
                  {f.type === "image" && (
                    <div className="w-[98%]">
                      <ImageUploader
                        images={images[f.label] || []}
                        onUpload={(e) => handleImageUpload(f.label, e)}
                        onRemove={(idx) => handleImageRemove(f.label, idx)}
                        multiple={false}
                        label={f.label}
                      />
                    </div>
                  )}
                  {(f.type === "radio" || f.type === "select") && (
                    <div className="w-[98%]">
                      <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                        {f.label}{" "}
                        {f.required && <span className="text-red-500">*</span>}
                      </label>
                      {f.type === "radio" ? (
                        <div className="grid grid-cols-1 gap-2">
                          {f.options.map((opt, oidx) => (
                            <label
                              key={oidx}
                              className="flex items-center gap-2 p-2 border rounded cursor-pointer text-[hsl(173,100%,25%)]"
                            >
                              <input
                                type="radio"
                                name={f.label}
                                value={opt.label}
                                checked={values[f.label] === opt.label}
                                onChange={() =>
                                  handleChange(f.label, opt.label)
                                }
                              />
                              <span>{opt.label}</span>
                              <span className="text-xs text-gray-500">
                                {opt.extra > 0
                                  ? `+${opt.extra} ر.س`
                                  : "بدون زيادة"}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <select
                          className="w-full text-[hsl(173,100%,25%)] p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                          value={values[f.label] || ""}
                          onChange={(e) =>
                            handleChange(f.label, e.target.value)
                          }
                          required={f.required}
                        >
                          <option value="">اختر...</option>
                          {f.options.map((opt, oidx) => (
                            <option key={oidx} value={opt.label}>
                              {opt.label}{" "}
                              {opt.extra > 0 ? `(+${opt.extra} ر.س)` : ""}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                  {f.type === "checkbox" && (
                    <div className="w-[98%]">
                      <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                        {f.label}{" "}
                        {f.required && <span className="text-red-500">*</span>}
                      </label>
                      <div className="space-y-2">
                        {f.options.map((opt, oidx) => (
                          <label
                            key={oidx}
                            className="flex items-center gap-2 p-2 border rounded cursor-pointer text-[hsl(173,100%,25%)]"
                          >
                            <input
                              type="checkbox"
                              value={opt.label}
                              checked={
                                values[f.label]?.includes(opt.label) || false
                              }
                              onChange={(e) => {
                                const currentValues = values[f.label] || [];
                                if (e.target.checked) {
                                  handleChange(f.label, [
                                    ...currentValues,
                                    opt.label,
                                  ]);
                                } else {
                                  handleChange(
                                    f.label,
                                    currentValues.filter((v) => v !== opt.label)
                                  );
                                }
                              }}
                            />
                            <span>{opt.label}</span>
                            <span className="text-xs text-gray-500">
                              {opt.extra > 0
                                ? `+${opt.extra} ر.س`
                                : "بدون زيادة"}
                            </span>
                          </label>
                        ))}
                        {f.hasOtherOption && (
                          <div className="space-y-2">
                            <label className="flex items-center gap-2 p-2 border rounded cursor-pointer text-[hsl(173,100%,25%)]">
                              <input
                                type="checkbox"
                                checked={values[`${f.label}_other`] || false}
                                onChange={(e) =>
                                  handleChange(
                                    `${f.label}_other`,
                                    e.target.checked
                                  )
                                }
                              />
                              <span>أخرى:</span>
                            </label>
                            {values[`${f.label}_other`] && (
                              <input
                                type="text"
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                placeholder="اكتب هنا..."
                                value={values[`${f.label}_other_text`] || ""}
                                onChange={(e) =>
                                  handleChange(
                                    `${f.label}_other_text`,
                                    e.target.value
                                  )
                                }
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* <div className="text-xl font-bold text-[hsl(173,100%,25%)] text-center">
              السعر النهائي: {finalPrice} ر.س
            </div> */}
            {error && <div className="text-red-600 text-center">{error}</div>}
            <button
              type="submit"
              className="w-[98%] cursor-pointer bg-[hsl(173,100%,25%)] text-white py-3 rounded-md font-semibold text-lg hover:bg-[hsl(173,100%,20%)] transition-colors"
              disabled={submitting}
            >
              {submitting ? "جاري الإرسال..." : "تأكيد الحجز"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default TripBookingForm;
