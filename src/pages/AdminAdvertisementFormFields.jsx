import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import { FaPlus, FaEdit, FaTrash, FaSave, FaTimes } from "react-icons/fa";
import {
  collection,
  query,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase/config";

const AdminAdvertisementFormFields = () => {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingField, setEditingField] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    label: "",
    placeholder: "",
    type: "text",
    required: false,
    options: [],
  });

  const fieldTypes = [
    { value: "text", label: "نص" },
    { value: "email", label: "بريد إلكتروني" },
    { value: "tel", label: "رقم هاتف" },
    { value: "number", label: "رقم" },
    { value: "textarea", label: "نص طويل" },
    { value: "select", label: "قائمة منسدلة" },
    { value: "checkbox", label: "خانة اختيار" },
    { value: "radio", label: "زر راديو" },
    { value: "date", label: "تاريخ" },
    { value: "url", label: "رابط" },
  ];

  useEffect(() => {
    loadFields();
  }, []);

  const loadFields = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, "advertisementFormFields"),
        orderBy("order", "asc")
      );
      const querySnapshot = await getDocs(q);
      const fieldsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setFields(fieldsData);
    } catch (error) {
      console.error("Error loading fields:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const fieldData = {
        ...formData,
        order: editingField ? editingField.order : fields.length + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editingField) {
        await updateDoc(
          doc(db, "advertisementFormFields", editingField.id),
          fieldData
        );
      } else {
        await addDoc(collection(db, "advertisementFormFields"), fieldData);
      }

      setFormData({
        label: "",
        placeholder: "",
        type: "text",
        required: false,
        options: [],
      });
      setEditingField(null);
      setShowForm(false);
      await loadFields();
    } catch (error) {
      console.error("Error saving field:", error);
      alert("حدث خطأ أثناء حفظ الحقل");
    }
  };

  const handleEdit = (field) => {
    setEditingField(field);
    setFormData({
      label: field.label,
      placeholder: field.placeholder || "",
      type: field.type,
      required: field.required || false,
      options: field.options || [],
    });
    setShowForm(true);
  };

  const handleDelete = async (fieldId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الحقل؟")) {
      try {
        await deleteDoc(doc(db, "advertisementFormFields", fieldId));
        await loadFields();
      } catch (error) {
        console.error("Error deleting field:", error);
        alert("حدث خطأ أثناء حذف الحقل");
      }
    }
  };

  const addOption = () => {
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, ""],
    }));
  };

  const removeOption = (index) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  const updateOption = (index, value) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.map((option, i) => (i === index ? value : option)),
    }));
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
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
              تخصيص حقول نموذج الإعلانات
            </h1>
            <p className="text-gray-600 mt-2">
              إضافة وتعديل الحقول المخصصة لنموذج الإعلانات
            </p>
          </div>
          <button
            onClick={() => {
              setEditingField(null);
              setFormData({
                label: "",
                placeholder: "",
                type: "text",
                required: false,
                options: [],
              });
              setShowForm(true);
            }}
            className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors flex items-center gap-2"
          >
            <FaPlus />
            إضافة حقل جديد
          </button>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold text-gray-800">
                    {editingField ? "تعديل الحقل" : "إضافة حقل جديد"}
                  </h2>
                  <button
                    onClick={() => setShowForm(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <FaTimes size={20} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Label */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      عنوان الحقل *
                    </label>
                    <input
                      type="text"
                      value={formData.label}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          label: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      required
                    />
                  </div>

                  {/* Placeholder */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      النص التوضيحي
                    </label>
                    <input
                      type="text"
                      value={formData.placeholder}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          placeholder: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                    />
                  </div>

                  {/* Type */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      نوع الحقل *
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          type: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      required
                    >
                      {fieldTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Required */}
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="required"
                      checked={formData.required}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          required: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)] border-gray-300 rounded"
                    />
                    <label
                      htmlFor="required"
                      className="mr-2 text-sm text-gray-700"
                    >
                      حقل مطلوب
                    </label>
                  </div>

                  {/* Options for select/radio/checkbox */}
                  {(formData.type === "select" ||
                    formData.type === "radio" ||
                    formData.type === "checkbox") && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        الخيارات
                      </label>
                      <div className="space-y-2">
                        {formData.options.map((option, index) => (
                          <div key={index} className="flex gap-2">
                            <input
                              type="text"
                              value={option}
                              onChange={(e) =>
                                updateOption(index, e.target.value)
                              }
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                              placeholder={`الخيار ${index + 1}`}
                            />
                            <button
                              type="button"
                              onClick={() => removeOption(index)}
                              className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addOption}
                          className="px-3 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 flex items-center gap-2"
                        >
                          <FaPlus />
                          إضافة خيار
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Submit Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      className="flex-1 bg-[hsl(173,100%,25%)] text-white py-2 px-4 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors flex items-center justify-center gap-2"
                    >
                      <FaSave />
                      {editingField ? "تحديث" : "حفظ"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Fields List */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    عنوان الحقل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    نوع الحقل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    مطلوب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الترتيب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fields.map((field) => (
                  <tr key={field.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {field.label}
                      </div>
                      {field.placeholder && (
                        <div className="text-sm text-gray-500">
                          {field.placeholder}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {fieldTypes.find((t) => t.value === field.type)?.label ||
                        field.type}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {field.required ? (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                          نعم
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs">
                          لا
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {field.order}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <button
                          onClick={() => handleEdit(field)}
                          className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                          title="تعديل"
                        >
                          <FaEdit />
                        </button>
                        <button
                          onClick={() => handleDelete(field.id)}
                          className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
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
          </div>

          {fields.length === 0 && (
            <div className="text-center py-12">
              <FaEdit className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                لا توجد حقول مخصصة
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                ابدأ بإضافة حقول مخصصة لنموذج الإعلانات
              </p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminAdvertisementFormFields;
