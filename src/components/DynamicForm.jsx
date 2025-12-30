import React, { useState, useEffect } from "react";
import { getFormFields } from "../services/formFieldsApi";
import { getActiveAdminFieldValues } from "../services/adminFieldValuesApi";
import ImageUploader from "./ImageUploader"; // Assuming this is for file type
import SingleImageUploader from "./SingleImageUploader"; // For image type

const DynamicForm = ({
  category,
  values = {},
  onChange,
  onSubmit,
  loading = false,
  submitText = "إرسال",
  showSubmitButton = true,
}) => {
  const [fields, setFields] = useState([]);
  const [adminFieldValues, setAdminFieldValues] = useState([]);
  const [formValues, setFormValues] = useState(values);
  const [formLoading, setFormLoading] = useState(true);

  useEffect(() => {
    loadFields();
  }, [category]);

  useEffect(() => {
    setFormValues(values);
  }, [values]);

  const loadFields = async () => {
    try {
      setFormLoading(true);

      // Load custom form fields
      const customFields = await getFormFields(category);
      setFields(customFields);

      // Load admin field values for this category
      const adminValues = await getActiveAdminFieldValues(category);
      setAdminFieldValues(adminValues);
    } catch (error) {
    } finally {
      setFormLoading(false);
    }
  };

  const handleFieldChange = (fieldId, value) => {
    const newValues = { ...formValues, [fieldId]: value };
    setFormValues(newValues);
    onChange(newValues);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(formValues);
    }
  };

  const renderField = (field) => {
    const fieldId = field.id || field.label;
    const value = formValues[fieldId] || "";

    // Handle admin fields - they should be read-only for users
    if (field.isAdminField || field.type.startsWith("admin_")) {
      return (
        <div className="bg-gray-100 p-3 rounded-md border border-gray-300">
          <div className="text-sm text-gray-600 mb-1">
            {field.label} (حقل المدير)
          </div>
          <div className="text-gray-500 italic">سيتم ملؤه من قبل المدير</div>
        </div>
      );
    }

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
          <ImageUploader
            images={
              Array.isArray(value)
                ? value.map((file) => ({ url: URL.createObjectURL(file) }))
                : []
            }
            onUpload={(e) =>
              handleFieldChange(fieldId, Array.from(e.target.files))
            }
            onRemove={() => handleFieldChange(fieldId, [])}
            onReorder={() => {}}
            uploading={false}
            multiple={true}
            label={field.placeholder || "اضغط أو اسحب الملفات هنا للرفع"}
            accept="*/*"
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

  const content = (
    <>
      {/* Custom form fields */}
      {fields.map((field, index) => (
        <div key={field.id || index}>
          <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
            {field.label}
            {field.required && <span className="text-red-500 mr-1">*</span>}
          </label>
          {renderField(field)}
        </div>
      ))}

      {/* Admin Field Values Display */}
      {adminFieldValues.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-800 mb-3">
            القيم المخصصة من المدير
          </h3>
          <div className="space-y-2">
            {adminFieldValues.map((valueEntry, index) => (
              <div
                key={valueEntry.id || index}
                className="bg-white p-3 rounded border"
              >
                <div className="text-sm text-gray-500 mb-2">
                  {new Date(valueEntry.createdAt).toLocaleDateString("ar-SA")}
                </div>
                <div className="space-y-1">
                  {Object.entries(valueEntry.values).map(([fieldId, value]) => (
                    <div key={fieldId} className="text-sm">
                      <span className="font-semibold text-gray-700">
                        {fieldId}:
                      </span>
                      <span className="text-gray-600 mr-2"> {value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showSubmitButton && (
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[hsl(173,100%,25%)] text-white py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50"
        >
          {loading ? "جاري الإرسال..." : submitText}
        </button>
      )}
    </>
  );

  return showSubmitButton ? (
    <form onSubmit={handleSubmit} className="space-y-5">
      {content}
    </form>
  ) : (
    <div className="space-y-5">{content}</div>
  );
};

export default DynamicForm;
