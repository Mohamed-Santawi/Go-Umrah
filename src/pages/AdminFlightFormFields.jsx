import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaTimes,
  FaEye,
  FaEyeSlash,
  FaCheck,
} from "react-icons/fa";

// Default static fields that should always exist
const DEFAULT_STATIC_FIELDS = [
  {
    id: "static_from",
    label: "من",
    type: "text",
    required: true,
    placeholder: "أدخل مطار المغادرة",
    options: [],
    isStatic: true,
    order: 1,
  },
  {
    id: "static_to",
    label: "إلى",
    type: "text",
    required: true,
    placeholder: "أدخل مطار الوصول",
    options: [],
    isStatic: true,
    order: 2,
  },
  {
    id: "static_tripType",
    label: "نوع الرحلة",
    type: "select",
    required: false,
    placeholder: "",
    options: [
      { value: "oneWay", label: "ذهاب فقط" },
      { value: "roundTrip", label: "ذهاب وعودة" },
    ],
    isStatic: true,
    order: 3,
  },
  {
    id: "static_departureDate",
    label: "تاريخ المغادرة",
    type: "date",
    required: true,
    placeholder: "",
    options: [],
    isStatic: true,
    order: 4,
  },
  {
    id: "static_returnDate",
    label: "تاريخ العودة",
    type: "date",
    required: false,
    placeholder: "",
    options: [],
    isStatic: true,
    order: 5,
  },
  {
    id: "static_adults",
    label: "عدد البالغين",
    type: "number",
    required: true,
    placeholder: "",
    options: [],
    isStatic: true,
    order: 6,
  },
  {
    id: "static_children",
    label: "عدد الأطفال",
    type: "number",
    required: false,
    placeholder: "",
    options: [],
    isStatic: true,
    order: 7,
  },
  {
    id: "static_infants",
    label: "عدد الرضع",
    type: "number",
    required: false,
    placeholder: "",
    options: [],
    isStatic: true,
    order: 8,
  },
  {
    id: "static_cabinClass",
    label: "فئة المقعد",
    type: "select",
    required: false,
    placeholder: "",
    options: [
      { value: "economy", label: "الاقتصادية" },
      { value: "premiumEconomy", label: "الاقتصادية المميزة" },
      { value: "business", label: "رجال الأعمال" },
      { value: "first", label: "الدرجة الأولى" },
    ],
    isStatic: true,
    order: 9,
  },
];

const AdminFlightFormFields = () => {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingField, setEditingField] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  const fieldTypes = [
    { value: "text", label: "نص" },
    { value: "email", label: "بريد إلكتروني" },
    { value: "tel", label: "رقم هاتف" },
    { value: "number", label: "رقم" },
    { value: "date", label: "تاريخ" },
    { value: "select", label: "قائمة منسدلة" },
    { value: "radio", label: "أزرار راديو" },
    { value: "checkbox", label: "صناديق اختيار" },
    { value: "textarea", label: "نص طويل" },
    { value: "image", label: "صورة" },
    { value: "file", label: "ملف" },
  ];

  useEffect(() => {
    loadFields();
  }, []);

  const loadFields = async () => {
    try {
      setLoading(true);
      const configDoc = await getDoc(doc(db, "flightFormFields", "config"));

      let allFields = [];

      if (configDoc.exists()) {
        const savedFields = configDoc.data().fields || [];

        // Separate static and dynamic fields
        const savedStaticFields = savedFields.filter((f) => f.isStatic);
        const savedDynamicFields = savedFields.filter((f) => !f.isStatic);

        // Merge default static fields with saved static fields (preserve saved order/edits)
        const staticFieldsMap = new Map();
        DEFAULT_STATIC_FIELDS.forEach((field) => {
          staticFieldsMap.set(field.id, field);
        });

        // Update static fields with saved values if they exist
        savedStaticFields.forEach((savedField) => {
          if (staticFieldsMap.has(savedField.id)) {
            staticFieldsMap.set(savedField.id, {
              ...staticFieldsMap.get(savedField.id),
              ...savedField, // Preserve saved order and any edits
            });
          }
        });

        // Combine static and dynamic fields
        allFields = [
          ...Array.from(staticFieldsMap.values()),
          ...savedDynamicFields,
        ];
      } else {
        // If no config exists, use default static fields only
        allFields = [...DEFAULT_STATIC_FIELDS];
      }

      // Ensure all fields have an order property
      allFields = allFields.map((field, index) => ({
        ...field,
        order: field.order !== undefined ? field.order : index + 1,
      }));

      // Sort by order
      allFields.sort((a, b) => (a.order || 0) - (b.order || 0));

      setFields(allFields);
    } catch (error) {

      setError("حدث خطأ أثناء تحميل الحقول");
    } finally {
      setLoading(false);
    }
  };

  const saveFields = async (updatedFields) => {
    try {
      await setDoc(doc(db, "flightFormFields", "config"), {
        fields: updatedFields,
        updatedAt: new Date().toISOString(),
      });
      setFields(updatedFields);
      return true;
    } catch (error) {

      setError("حدث خطأ أثناء حفظ الحقول");
      return false;
    }
  };

  const handleAddField = () => {
    const newField = {
      id: Date.now().toString(),
      label: "",
      type: "text",
      required: false,
      placeholder: "",
      options: [],
      order: fields.length + 1, // Set order to be last
      isStatic: false, // New fields are not static
    };
    setEditingField(newField);
    setShowAddForm(true);
  };

  const handleEditField = (field) => {
    setEditingField({ ...field });
    setShowAddForm(true);
  };

  const handleDeleteField = (fieldId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الحقل؟")) {
      let updatedFields = fields.filter((field) => field.id !== fieldId);
      // Reorder remaining fields
      updatedFields = updatedFields.map((field, index) => ({
        ...field,
        order: index + 1,
      }));
      setFields(updatedFields);
      setHasUnsavedChanges(true);
    }
  };

  const moveField = (fieldId, direction) => {
    const currentIndex = fields.findIndex((f) => f.id === fieldId);
    if (currentIndex === -1) return;

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= fields.length) return;

    const newFields = [...fields];
    const [movedField] = newFields.splice(currentIndex, 1);
    newFields.splice(newIndex, 0, movedField);

    // Update orders
    const updatedFields = newFields.map((field, index) => ({
      ...field,
      order: index + 1,
    }));

    setFields(updatedFields);
    setHasUnsavedChanges(true);
  };

  const handleSaveField = async () => {
    if (!editingField.label.trim()) {
      alert("يرجى إدخال اسم الحقل");
      return;
    }

    let updatedFields;
    if (editingField.id && fields.find((f) => f.id === editingField.id)) {
      // Update existing field - preserve isStatic flag
      const existingField = fields.find((f) => f.id === editingField.id);
      updatedFields = fields.map((field) =>
        field.id === editingField.id
          ? { ...editingField, isStatic: existingField.isStatic || false }
          : field
      );
    } else {
      // Add new field
      const newField = {
        ...editingField,
        id: Date.now().toString(),
        order: editingField.order || fields.length + 1,
        isStatic: false, // New fields are never static
      };
      updatedFields = [...fields, newField];
    }

    // Ensure all fields have order and sort
    updatedFields = updatedFields.map((field, index) => ({
      ...field,
      order: field.order !== undefined ? field.order : index + 1,
    }));
    updatedFields.sort((a, b) => (a.order || 0) - (b.order || 0));

    setFields(updatedFields);
    setShowAddForm(false);
    setEditingField(null);
    setHasUnsavedChanges(true);
  };

  const handleSaveAllChanges = async () => {
    // Ensure all fields have order and sort
    const sortedFields = [...fields].map((field, index) => ({
      ...field,
      order: field.order !== undefined ? field.order : index + 1,
    }));
    sortedFields.sort((a, b) => (a.order || 0) - (b.order || 0));

    const success = await saveFields(sortedFields);
    if (success) {
      setHasUnsavedChanges(false);
      setSuccessMessage("تم حفظ جميع التغييرات بنجاح");
      setShowSuccessMessage(true);

      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessMessage("");
      }, 3000);
    }
  };

  const handleCancelEdit = () => {
    setShowAddForm(false);
    setEditingField(null);
  };

  const handleAddOption = () => {
    if (!editingField.options) {
      setEditingField({ ...editingField, options: [] });
    }
    const newOption = {
      value: "",
      label: "",
    };
    setEditingField({
      ...editingField,
      options: [...(editingField.options || []), newOption],
    });
  };

  const handleUpdateOption = (index, field, value) => {
    const updatedOptions = [...editingField.options];
    updatedOptions[index] = { ...updatedOptions[index], [field]: value };
    setEditingField({ ...editingField, options: updatedOptions });
  };

  const handleRemoveOption = (index) => {
    const updatedOptions = editingField.options.filter((_, i) => i !== index);
    setEditingField({ ...editingField, options: updatedOptions });
  };

  const getFieldTypeLabel = (type) => {
    return fieldTypes.find((t) => t.value === type)?.label || type;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              إدارة حقول نموذج الطيران
            </h1>
            <p className="text-gray-600 mt-2">
              إضافة وتعديل الحقول الإضافية في نموذج البحث عن الطيران
            </p>
          </div>
          <button
            onClick={handleAddField}
            className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center space-x-2 rtl:space-x-reverse"
          >
            <FaPlus />
            <span>إضافة حقل جديد</span>
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Fields List */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الترتيب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    اسم الحقل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    النوع
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    مطلوب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الخيارات
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fields.map((field, index) => (
                  <tr key={field.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-center gap-1">
                        <button
                          onClick={() => moveField(field.id, "up")}
                          disabled={index === 0}
                          className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          title="نقل لأعلى"
                        >
                          ↑
                        </button>
                        <span className="text-center font-semibold text-sm">
                          {field.order || index + 1}
                        </span>
                        <button
                          onClick={() => moveField(field.id, "down")}
                          disabled={index === fields.length - 1}
                          className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          title="نقل لأسفل"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-medium text-gray-900">
                            {field.label}
                          </div>
                          {field.isStatic && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                              أساسي
                            </span>
                          )}
                        </div>
                        {field.placeholder && (
                          <div className="text-sm text-gray-500">
                            {field.placeholder}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {getFieldTypeLabel(field.type)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {field.required ? (
                        <span className="text-green-600">نعم</span>
                      ) : (
                        <span className="text-gray-400">لا</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {field.options && field.options.length > 0 ? (
                        <div className="space-y-1">
                          {field.options.slice(0, 2).map((option, index) => (
                            <div key={index} className="text-xs">
                              {option.label}
                            </div>
                          ))}
                          {field.options.length > 2 && (
                            <div className="text-xs text-gray-400">
                              +{field.options.length - 2} المزيد
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <button
                          onClick={() => handleEditField(field)}
                          className="text-blue-600 cursor-pointer hover:text-blue-900 p-2 rounded hover:bg-blue-50 transition-colors"
                          title="تعديل"
                        >
                          <FaEdit />
                        </button>
                        <button
                          onClick={() => handleDeleteField(field.id)}
                          className="text-red-600 cursor-pointer hover:text-red-900 p-2 rounded hover:bg-red-50 transition-colors"
                          title="حذف"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {fields.length === 0 && (
              <div className="text-center py-12">
                <FaPlus className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  لا توجد حقول إضافية
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  ابدأ بإضافة حقول جديدة للنموذج
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Save Changes Button */}
        <div className="flex justify-end items-center gap-4">
          {hasUnsavedChanges && (
            <span className="text-sm text-orange-600">
              لديك تغييرات غير محفوظة
            </span>
          )}
          <button
            onClick={handleSaveAllChanges}
            disabled={!hasUnsavedChanges}
            className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 rtl:space-x-reverse"
          >
            <FaSave />
            <span>حفظ التغييرات</span>
          </button>
        </div>

        {/* Success Message Toast */}
        {showSuccessMessage && successMessage && (
          <div
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50"
            style={{
              animation: "slideDown 0.3s ease-out",
            }}
          >
            <div className="bg-green-500 text-white px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 rtl:space-x-reverse min-w-[300px]">
              <FaCheck className="text-xl" />
              <span className="font-medium">{successMessage}</span>
            </div>
          </div>
        )}

        {/* Add/Edit Field Modal */}
        {showAddForm && editingField && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  {editingField.id &&
                  fields.find((f) => f.id === editingField.id)
                    ? "تعديل الحقل"
                    : "إضافة حقل جديد"}
                </h3>
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-400 cursor-pointer hover:text-gray-600"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="space-y-4">
                {/* Field Label */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم الحقل *
                  </label>
                  <input
                    type="text"
                    value={editingField.label}
                    onChange={(e) =>
                      setEditingField({
                        ...editingField,
                        label: e.target.value,
                      })
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="مثال: ملاحظات إضافية"
                  />
                </div>

                {/* Field Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    نوع الحقل
                    {editingField.isStatic && (
                      <span className="text-xs text-gray-500 mr-2">
                        (حقل أساسي)
                      </span>
                    )}
                  </label>
                  <select
                    value={editingField.type}
                    onChange={(e) =>
                      setEditingField({ ...editingField, type: e.target.value })
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {fieldTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Placeholder */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    النص التوضيحي
                  </label>
                  <input
                    type="text"
                    value={editingField.placeholder || ""}
                    onChange={(e) =>
                      setEditingField({
                        ...editingField,
                        placeholder: e.target.value,
                      })
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="مثال: اكتب ملاحظاتك هنا"
                  />
                </div>

                {/* Required Field */}
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="required"
                    checked={editingField.required || false}
                    onChange={(e) =>
                      setEditingField({
                        ...editingField,
                        required: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label
                    htmlFor="required"
                    className="mr-2 block text-sm text-gray-900"
                  >
                    حقل مطلوب
                  </label>
                </div>

                {/* Options for select, radio, checkbox */}
                {(editingField.type === "select" ||
                  editingField.type === "radio" ||
                  editingField.type === "checkbox") && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        الخيارات
                      </label>
                      <button
                        type="button"
                        onClick={handleAddOption}
                        className="text-sm text-blue-600 cursor-pointer hover:text-blue-800"
                      >
                        <FaPlus className="inline mr-1" />
                        إضافة خيار
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(editingField.options || []).map((option, index) => (
                        <div
                          key={index}
                          className="flex items-center space-x-2 rtl:space-x-reverse"
                        >
                          <input
                            type="text"
                            value={option.label}
                            onChange={(e) =>
                              handleUpdateOption(index, "label", e.target.value)
                            }
                            placeholder="نص الخيار"
                            className="flex-1 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                          <input
                            type="text"
                            value={option.value}
                            onChange={(e) =>
                              handleUpdateOption(index, "value", e.target.value)
                            }
                            placeholder="قيمة الخيار"
                            className="flex-1 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(index)}
                            className="text-red-600 cursor-pointer hover:text-red-800"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 rtl:space-x-reverse mt-6">
                <button
                  onClick={handleCancelEdit}
                  className="px-4 py-2 cursor-pointer border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveField}
                  className="px-4 py-2 cursor-pointer bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center space-x-2 rtl:space-x-reverse"
                >
                  <FaSave />
                  <span>حفظ</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminFlightFormFields;
