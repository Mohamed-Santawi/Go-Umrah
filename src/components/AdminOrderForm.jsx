import React, { useState, useEffect } from "react";
import { getFormFields } from "../services/formFieldsApi";

const AdminOrderForm = ({ category, orderData, onSave, onCancel }) => {
  const [fields, setFields] = useState([]);
  const [adminValues, setAdminValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadFields();
  }, [category]);

  const loadFields = async () => {
    try {
      setLoading(true);
      const customFields = await getFormFields(category);
      // Filter only admin fields
      const adminFields = customFields.filter(
        (field) => field.isAdminField || field.type.startsWith("admin_")
      );
      setFields(adminFields);

      // Initialize admin values from orderData if available
      if (orderData?.adminFormData) {
        setAdminValues(orderData.adminFormData);
      }
    } catch (error) {
      console.error("Error loading admin fields:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (fieldId, value) => {
    setAdminValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await onSave({
        ...orderData,
        adminFormData: adminValues,
        adminFieldsUpdatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error saving admin data:", error);
    } finally {
      setSaving(false);
    }
  };

  const renderAdminField = (field) => {
    const fieldId = field.id || field.label;
    const value = adminValues[fieldId] || "";

    switch (field.type) {
      case "admin_text":
      case "admin_notes":
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          />
        );

      case "admin_number":
      case "admin_price":
      case "admin_discount":
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, Number(e.target.value))}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          />
        );

      case "admin_date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          />
        );

      case "admin_status":
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          >
            <option value="">اختر الحالة</option>
            <option value="pending">قيد الانتظار</option>
            <option value="confirmed">مؤكد</option>
            <option value="completed">مكتمل</option>
            <option value="cancelled">ملغي</option>
          </select>
        );

      case "admin_select":
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          >
            <option value="">اختر {field.label}</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option.label}>
                {option.label}
              </option>
            ))}
          </select>
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
      </div>
    );
  }

  if (fields.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-4">
          حقول المدير
        </h3>
        <p className="text-gray-500 text-center py-4">
          لا توجد حقول مدير مخصصة لهذه الفئة
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-4">
        حقول المدير - {category}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {fields.map((field, index) => (
          <div key={field.id || index}>
            <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
              {field.label}
              {field.required && <span className="text-red-500 mr-1">*</span>}
            </label>
            {renderAdminField(field)}
            {field.placeholder && (
              <p className="text-xs text-gray-500 mt-1">{field.placeholder}</p>
            )}
          </div>
        ))}

        <div className="flex gap-2 justify-end pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50"
          >
            {saving ? "جاري الحفظ..." : "حفظ"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminOrderForm;
