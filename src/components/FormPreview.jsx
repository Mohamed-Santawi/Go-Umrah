import React, { useState, useEffect } from "react";
import { getFormFields } from "../services/formFieldsApi";
import { getActiveAdminFieldValues } from "../services/adminFieldValuesApi";
import ImageUploader from "./ImageUploader";
import SingleImageUploader from "./SingleImageUploader";

const FormPreview = ({
  category,
  onSubmit,
  submitText = "إرسال",
  loading = false,
}) => {
  const [fields, setFields] = useState([]);
  const [adminFieldValues, setAdminFieldValues] = useState([]);
  const [formValues, setFormValues] = useState({});
  const [formLoading, setFormLoading] = useState(true);

  useEffect(() => {
    loadFormData();
  }, [category]);

  const loadFormData = async () => {
    try {
      setFormLoading(true);

      // Load custom form fields
      const customFields = await getFormFields(category);

      // For visa category, also load existing visa form fields
      let allFields = [...customFields];
      if (category === "visa") {
        try {
          const { collection, getDocs } = await import("firebase/firestore");
          const { db } = await import("../firebase/config");
          const querySnapshot = await getDocs(collection(db, "visaFormFields"));
          const visaFields = querySnapshot.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

          console.log("Loaded visa fields from Firestore:", visaFields);

          // Deduplicate by label
          const seen = new Set();
          const unique = [];
          for (const f of visaFields) {
            const key = (f.label || "").trim();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            unique.push(f);
          }

          // Add existing visa fields to the beginning
          allFields = [...unique, ...customFields];

          // If no visa fields found, add some default ones for preview
          if (unique.length === 0) {
            const defaultVisaFields = [
              {
                id: "name",
                label: "الاسم الكامل",
                type: "text",
                required: true,
                placeholder: "أدخل اسمك الكامل",
              },
              {
                id: "email",
                label: "البريد الإلكتروني",
                type: "email",
                required: true,
                placeholder: "أدخل بريدك الإلكتروني",
              },
              {
                id: "phone",
                label: "رقم الهاتف",
                type: "tel",
                required: true,
                placeholder: "أدخل رقم هاتفك",
              },
              {
                id: "passport",
                label: "رقم جواز السفر",
                type: "text",
                required: true,
                placeholder: "أدخل رقم جواز السفر",
              },
              {
                id: "nationality",
                label: "الجنسية",
                type: "text",
                required: true,
                placeholder: "أدخل جنسيتك",
              },
              {
                id: "birthDate",
                label: "تاريخ الميلاد",
                type: "date",
                required: true,
              },
              {
                id: "passportExpiry",
                label: "تاريخ انتهاء جواز السفر",
                type: "date",
                required: true,
              },
              {
                id: "travelDate",
                label: "تاريخ السفر",
                type: "date",
                required: true,
              },
              {
                id: "returnDate",
                label: "تاريخ العودة",
                type: "date",
                required: true,
              },
              {
                id: "purpose",
                label: "الغرض من السفر",
                type: "textarea",
                required: true,
                placeholder: "اذكر الغرض من السفر",
              },
              {
                id: "documents",
                label: "المستندات المطلوبة",
                type: "file",
                required: true,
              },
              {
                id: "photo",
                label: "الصورة الشخصية",
                type: "image",
                required: true,
              },
            ];
            allFields = [...defaultVisaFields, ...customFields];
            console.log(
              "Using default visa fields for preview:",
              defaultVisaFields
            );
          }
        } catch (visaError) {
          console.error("Error loading visa fields:", visaError);
          // Add default fields as fallback
          const defaultVisaFields = [
            {
              id: "name",
              label: "الاسم الكامل",
              type: "text",
              required: true,
              placeholder: "أدخل اسمك الكامل",
            },
            {
              id: "email",
              label: "البريد الإلكتروني",
              type: "email",
              required: true,
              placeholder: "أدخل بريدك الإلكتروني",
            },
            {
              id: "phone",
              label: "رقم الهاتف",
              type: "tel",
              required: true,
              placeholder: "أدخل رقم هاتفك",
            },
            {
              id: "passport",
              label: "رقم جواز السفر",
              type: "text",
              required: true,
              placeholder: "أدخل رقم جواز السفر",
            },
            {
              id: "nationality",
              label: "الجنسية",
              type: "text",
              required: true,
              placeholder: "أدخل جنسيتك",
            },
            {
              id: "birthDate",
              label: "تاريخ الميلاد",
              type: "date",
              required: true,
            },
            {
              id: "passportExpiry",
              label: "تاريخ انتهاء جواز السفر",
              type: "date",
              required: true,
            },
            {
              id: "travelDate",
              label: "تاريخ السفر",
              type: "date",
              required: true,
            },
            {
              id: "returnDate",
              label: "تاريخ العودة",
              type: "date",
              required: true,
            },
            {
              id: "purpose",
              label: "الغرض من السفر",
              type: "textarea",
              required: true,
              placeholder: "اذكر الغرض من السفر",
            },
            {
              id: "documents",
              label: "المستندات المطلوبة",
              type: "file",
              required: true,
            },
            {
              id: "photo",
              label: "الصورة الشخصية",
              type: "image",
              required: true,
            },
          ];
          allFields = [...defaultVisaFields, ...customFields];
        }
      }

      setFields(allFields);

      // Load admin field values
      const adminValues = await getActiveAdminFieldValues(category);
      setAdminFieldValues(adminValues);

      // Initialize form values with sample data for preview
      const initialValues = {};
      allFields.forEach((field) => {
        if (field.type === "image") {
          initialValues[field.id || field.label] = [];
        } else if (field.type === "file") {
          initialValues[field.id || field.label] = null;
        } else {
          // Add sample data for preview
          const sampleData = {
            "الاسم الكامل": "أحمد محمد علي",
            "البريد الإلكتروني": "ahmed@example.com",
            "رقم الهاتف": "+966501234567",
            "رقم جواز السفر": "A12345678",
            الجنسية: "مصري",
            "تاريخ الميلاد": "1990-05-15",
            "تاريخ انتهاء جواز السفر": "2025-12-31",
            "تاريخ السفر": "2024-03-15",
            "تاريخ العودة": "2024-03-25",
            "الغرض من السفر": "عمرة",
            "المستندات المطلوبة": null,
            "الصورة الشخصية": [],
          };

          initialValues[field.id || field.label] =
            sampleData[field.label] || "";
        }
      });
      setFormValues(initialValues);
    } catch (error) {
      console.error("Error loading form data:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleFieldChange = (fieldId, value) => {
    setFormValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("FormPreview - Form submitted with values:", formValues);
    console.log("FormPreview - All fields:", fields);
    console.log("FormPreview - Admin field values:", adminFieldValues);

    // Show success message without actually submitting
    alert("تم إرسال النموذج بنجاح! هذه مجرد معاينة للنموذج.");

    if (onSubmit) {
      onSubmit(formValues);
    }
  };

  const renderField = (field) => {
    const fieldId = field.id || field.label;
    const value = formValues[fieldId] || "";

    // For admin fields, show them as filled with admin values
    if (field.isAdminField || field.type.startsWith("admin_")) {
      // Find admin value for this field
      const adminValue = adminFieldValues.find(
        (entry) => entry.values && entry.values[fieldId]
      );

      if (adminValue) {
        // Special handling for admin buttons
        if (field.type === "admin_button") {
          const buttonText = adminValue.values[fieldId] || field.buttonText || field.label;
          const buttonUrl = adminValue.values[`${fieldId}_url`] || field.buttonUrl;
          const isDisabled = adminValue.values[`${fieldId}_disabled`] || field.disabled;

          return (
            <div className="bg-green-50 p-3 rounded-md border border-green-200">
              <div className="text-sm text-green-600 mb-2">
                {field.label} (زر المدير)
              </div>
              <button
                type="button"
                className={`inline-block cursor-pointer bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 ${
                  isDisabled
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"
                    : ""
                }`}
                disabled={isDisabled}
                onClick={() => {
                  if (buttonUrl) {
                    window.open(buttonUrl, "_blank");
                  }
                }}
              >
                {buttonText}
              </button>
            </div>
          );
        }

        return (
          <div className="bg-green-50 p-3 rounded-md border border-green-200">
            <div className="text-sm text-green-600 mb-1">
              {field.label} (مملوء من المدير)
            </div>
            <div className="text-green-800 font-semibold">
              {adminValue.values[fieldId]}
            </div>
          </div>
        );
      } else {
        return (
          <div className="bg-gray-100 p-3 rounded-md border border-gray-300">
            <div className="text-sm text-gray-600 mb-1">
              {field.label} (حقل المدير)
            </div>
            <div className="text-gray-500 italic">سيتم ملؤه من قبل المدير</div>
          </div>
        );
      }
    }

    // Regular user fields
    switch (field.type) {
      case "text":
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "number":
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, Number(e.target.value))}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "email":
        return (
          <input
            type="email"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "tel":
        return (
          <input
            type="tel"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "time":
        return (
          <input
            type="time"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "select":
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          >
            <option value="">اختر {field.label}</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option.label}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "radio":
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={fieldId}
                  value={option.label}
                  checked={value === option.label}
                  onChange={(e) => handleFieldChange(fieldId, e.target.value)}
                  required={field.required}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        );

      case "checkbox":
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  value={option.label}
                  checked={Array.isArray(value) && value.includes(option.label)}
                  onChange={(e) => {
                    const currentValues = Array.isArray(value) ? value : [];
                    const newValues = e.target.checked
                      ? [...currentValues, option.label]
                      : currentValues.filter((v) => v !== option.label);
                    handleFieldChange(fieldId, newValues);
                  }}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        );

      case "textarea":
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            rows={4}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "file":
        return (
          <input
            type="file"
            onChange={(e) => handleFieldChange(fieldId, e.target.files)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );

      case "image":
        return (
          <SingleImageUploader
            onImageUpload={(imageUrl) => handleFieldChange(fieldId, imageUrl)}
            required={field.required}
          />
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            required={field.required}
          />
        );
    }
  };

  if (formLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Preview Header */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-blue-600 text-lg">👁️</span>
          <h3 className="text-lg font-semibold text-blue-800">
            معاينة النموذج
          </h3>
        </div>
        <p className="text-blue-700 text-sm">
          هذه معاينة للنموذج كما سيظهر للمستخدمين. البيانات المعروضة هي بيانات
          تجريبية للعرض فقط.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Form Fields */}
        {fields.map((field, index) => (
          <div key={field.id || index}>
            <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
              {field.label}
              {field.required && <span className="text-red-500 mr-1">*</span>}
            </label>
            {renderField(field)}
          </div>
        ))}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[hsl(173,100%,25%)] text-white py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50"
        >
          {loading ? "جاري الإرسال..." : "معاينة الإرسال"}
        </button>
      </form>
    </div>
  );
};

export default FormPreview;
