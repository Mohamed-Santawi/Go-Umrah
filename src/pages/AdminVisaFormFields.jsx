import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  addDoc,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import {
  getAdminFieldValues,
  saveAdminFieldValues,
} from "../services/adminFieldValuesApi";

const fieldTypes = [
  { value: "text", label: "نص" },
  { value: "email", label: "بريد إلكتروني" },
  { value: "tel", label: "رقم هاتف" },
  { value: "date", label: "تاريخ" },
  { value: "number", label: "رقم" },
  { value: "image", label: "صورة" },
  { value: "file", label: "ملف" },
  { value: "textarea", label: "نص طويل" },
  { value: "price", label: "السعر" },
  { value: "info", label: "معلومة عرضية" },
];

const AdminVisaFormFields = () => {
  const [fields, setFields] = useState([]);
  const [visas, setVisas] = useState([]);
  const [selectedVisaId, setSelectedVisaId] = useState("all"); // "all" means show all fields
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  // Form state
  const [formData, setFormData] = useState({
    label: "",
    type: "text",
    placeholder: "",
    required: false,
    order: 1,
    defaultValue: "", // For price and info fields
    visaId: "", // Associate field with a specific visa
  });

  // Auth check with permissions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
        return;
      }

      // Check page-specific permission
      const hasPagePermission = await checkPagePermission(user, location.pathname);
      if (!hasPagePermission) {
        navigate("/admin/dashboard");
        return;
      }

      // User has permission, fetch data
      fetchVisas();
      fetchFields();
    });
    return () => unsubscribe();
  }, [navigate, location.pathname]);

  // Fetch visas
  const fetchVisas = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "visas"));
      const visasData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setVisas(visasData.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (err) {
      console.error("Error fetching visas:", err);
    }
  };

  // Fetch fields
  const fetchFields = async () => {
    setLoading(true);
    setError("");
    try {
      const querySnapshot = await getDocs(collection(db, "visaFormFields"));
      const fieldsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // If no fields exist, initialize with default fields
      if (fieldsData.length === 0) {
        await initializeDefaultFields();
        // Fetch again after initialization
        const newQuerySnapshot = await getDocs(
          collection(db, "visaFormFields")
        );
        const newFieldsData = newQuerySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setFields(newFieldsData.sort((a, b) => a.order - b.order));
      } else {
        setFields(fieldsData.sort((a, b) => a.order - b.order));
      }
    } catch (err) {
      setError("فشل في تحميل حقول النموذج.");
    }
    setLoading(false);
  };

  // Initialize default fields
  const initializeDefaultFields = async () => {
    const defaultFields = [
      {
        label: "صورة من جواز السفر",
        type: "image",
        placeholder: "صورة من جواز السفر",
        required: true,
        order: 1,
      },
      {
        label: "صورة شخصية واضحة",
        type: "image",
        placeholder: "صورة شخصية واضحة",
        required: true,
        order: 2,
      },
      {
        label: "تاريخ الذهاب المرغوب",
        type: "date",
        placeholder: "يرجي ادخال تاريخ السفر كما هو في تذكرة الطيران",
        required: true,
        order: 3,
      },
      {
        label: "تاريخ العودة كما هو في تذكرة الطيران",
        type: "date",
        placeholder: "يجب الا تزيد المدة الاجمالية عن 80 يوم",
        required: true,
        order: 4,
      },
    ];

    try {
      for (const field of defaultFields) {
        await addDoc(collection(db, "visaFormFields"), {
          ...field,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {

      throw err;
    }
  };

  useEffect(() => {
    fetchVisas();
    fetchFields();
  }, []);

  // Toast effect
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Form handlers
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setFormData({
      label: "",
      type: "text",
      placeholder: "",
      required: false,
      order: 1,
      defaultValue: "",
      visaId: selectedVisaId !== "all" ? selectedVisaId : "",
    });
    setEditingField(null);
  };

  const handleAdd = () => {
    resetForm();
    setFormData((prev) => ({ ...prev, order: fields.length + 1 }));
    setShowForm(true);
  };

  const handleEdit = (field) => {
    setFormData({
      label: field.label || "",
      type: field.type || "text",
      placeholder: field.placeholder || "",
      required: field.required || false,
      order: field.order || 1,
      defaultValue: field.defaultValue || "",
      visaId: field.visaId || "",
    });
    setEditingField(field);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.label.trim()) {
      setError("اسم الحقل مطلوب.");
      return;
    }
    setActionLoading(true);
    setError("");
    try {
      const fieldData = {
        label: formData.label.trim(),
        type: formData.type,
        placeholder: formData.placeholder.trim(),
        required: formData.required,
        order: parseInt(formData.order),
        updatedAt: new Date().toISOString(),
        visaId: formData.visaId || null, // Associate field with visa (null means applies to all visas)
      };

      // Add defaultValue for price and info fields
      if (formData.type === "price" || formData.type === "info") {
        fieldData.defaultValue = formData.defaultValue || "";
      }

      let fieldId;
      if (editingField) {
        fieldId = editingField.id;
        await updateDoc(doc(db, "visaFormFields", fieldId), fieldData);
        setToast("تم تحديث الحقل بنجاح!");
      } else {
        const docRef = await addDoc(collection(db, "visaFormFields"), {
          ...fieldData,
          createdAt: new Date().toISOString(),
        });
        fieldId = docRef.id;
        setToast("تم إنشاء الحقل بنجاح!");
      }

      // If this is a price or info field with a value, save it to admin field values for all visa types
      if ((formData.type === "price" || formData.type === "info") && formData.defaultValue) {
        try {
          // Get all visa types
          const visasSnapshot = await getDocs(collection(db, "visas"));
          const visaTypes = visasSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          // Get current admin field values
          const currentValues = await getAdminFieldValues("visa");

          // Update or create value entries for each visa type
          for (const visa of visaTypes) {
            const visaType = visa.title;
            const fieldLabel = formData.label.trim();

            // Find existing value entry for this visa type and field
            const existingEntryIndex = currentValues.findIndex(
              (entry) => entry.visaType === visaType
            );

            if (existingEntryIndex >= 0) {
              // Update existing entry
              if (!currentValues[existingEntryIndex].values) {
                currentValues[existingEntryIndex].values = {};
              }
              currentValues[existingEntryIndex].values[fieldLabel] = formData.defaultValue;
              currentValues[existingEntryIndex].updatedAt = new Date().toISOString();
            } else {
              // Create new entry for this visa type
              currentValues.push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                category: "visa",
                visaType: visaType,
                values: {
                  [fieldLabel]: formData.defaultValue,
                },
                createdAt: new Date().toISOString(),
                isActive: true,
              });
            }
          }

          // Save all updated values
          await saveAdminFieldValues("visa", currentValues, ADMIN_EMAIL);
        } catch (valueError) {
          // Don't fail the whole operation if value saving fails
          console.error("Error saving field value:", valueError);
        }
      }

      setShowForm(false);
      resetForm();
      fetchFields();
    } catch (err) {
      setError("فشل في حفظ الحقل.");
    }
    setActionLoading(false);
  };

  const handleDelete = async (field) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الحقل؟")) return;
    setActionLoading(true);
    setError("");
    try {
      await deleteDoc(doc(db, "visaFormFields", field.id));
      setFields((prev) => prev.filter((f) => f.id !== field.id));
      setToast("تم حذف الحقل بنجاح!");
    } catch (err) {
      setError("فشل حذف الحقل.");

    }
    setActionLoading(false);
  };

  const moveField = async (fieldId, direction) => {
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

    setActionLoading(true);
    try {
      // Update all fields with new orders
      for (const field of updatedFields) {
        await updateDoc(doc(db, "visaFormFields", field.id), {
          order: field.order,
          updatedAt: new Date().toISOString(),
        });
      }
      setFields(updatedFields);
      setToast("تم تغيير ترتيب الحقول بنجاح!");
    } catch (err) {
      setError("فشل في تغيير الترتيب.");

    }
    setActionLoading(false);
  };

  return (
    <AdminLayout>
      {toast && (
        <div className="fixed z-50 px-6 py-3 text-white bg-green-500 rounded shadow-lg top-8 right-8">
          {toast}
        </div>
      )}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <label className="text-lg font-semibold text-gray-700">
            اختر نوع التأشيرة:
          </label>
          <select
            value={selectedVisaId}
            onChange={(e) => setSelectedVisaId(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          >
            <option value="all">جميع التأشيرات</option>
            {visas.map((visa) => (
              <option key={visa.id} value={visa.id}>
                {visa.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
          حقول نموذج طلب التأشيرة
          {selectedVisaId !== "all" && (
            <span className="text-lg font-normal text-gray-600 mr-2">
              ({visas.find((v) => v.id === selectedVisaId)?.title || ""})
            </span>
          )}
        </h1>
        <button
          className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-md cursor-pointer hover:bg-[hsl(173,100%,20%)] transition-colors"
          onClick={handleAdd}
        >
          إضافة حقل جديد
        </button>
      </div>
      {loading ? (
        <div className="text-center text-gray-500">جاري التحميل...</div>
      ) : error ? (
        <div className="text-center text-red-600">{error}</div>
      ) : (
        <>
          {(() => {
            // Filter fields based on selected visa
            const filteredFields =
              selectedVisaId === "all"
                ? fields
                : fields.filter(
                    (field) =>
                      !field.visaId || field.visaId === selectedVisaId
                  );

            if (filteredFields.length === 0) {
              return (
                <div className="text-center text-gray-500">
                  لا توجد حقول لهذا النوع من التأشيرة.
                </div>
              );
            }

            return (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <div className="overflow-x-auto bg-white rounded-lg shadow">
                    <table className="w-full text-right">
                      <thead>
                        <tr className="bg-gray-100">
                          <th className="px-2 py-3 font-semibold w-20">الترتيب</th>
                          <th className="px-2 py-3 font-semibold w-40">اسم الحقل</th>
                          <th className="px-2 py-3 font-semibold w-32">النوع</th>
                          <th className="px-2 py-3 font-semibold max-w-[200px]">
                            النص التوضيحي
                          </th>
                          <th className="px-2 py-3 font-semibold w-24">مطلوب</th>
                          <th className="px-2 py-3 font-semibold w-32">نوع التأشيرة</th>
                          <th className="px-2 py-3 font-semibold w-40">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFields.map((field, index) => (
                    <tr key={field.id} className="border-b align-top">
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => moveField(field.id, "up")}
                            disabled={index === 0 || actionLoading}
                            className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↑
                          </button>
                          <span className="text-center font-semibold">
                            {field.order}
                          </span>
                          <button
                            onClick={() => moveField(field.id, "down")}
                            disabled={
                              index === filteredFields.length - 1 || actionLoading
                            }
                            className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↓
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-3">{field.label}</td>
                      <td className="px-2 py-3">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">
                          {fieldTypes.find((t) => t.value === field.type)
                            ?.label || field.type}
                        </span>
                      </td>
                      <td className="px-2 py-3 max-w-[200px] whitespace-normal break-words">
                        {field.placeholder}
                      </td>
                      <td className="px-2 py-3">
                        <span
                          className={`px-2 py-1 rounded text-sm ${
                            field.required
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {field.required ? "نعم" : "لا"}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-2">
                          <button
                            className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                            onClick={() => handleEdit(field)}
                          >
                            تعديل
                          </button>
                          <button
                            className="bg-red-500 text-white px-3 cursor-pointer py-1 rounded hover:bg-red-600"
                            onClick={() => handleDelete(field)}
                            disabled={actionLoading}
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
                {/* Mobile Card List */}
                <div className="grid grid-cols-1 gap-4 md:hidden">
                  {filteredFields.map((field, index) => (
                    <div
                      key={field.id}
                      className="p-4 space-y-3 bg-white rounded-lg shadow"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-800">
                            {field.order}
                          </span>
                          <h3 className="font-semibold text-gray-800">
                            {field.label}
                          </h3>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => moveField(field.id, "up")}
                            disabled={index === 0 || actionLoading}
                            className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↑
                          </button>
                          <button
                            onClick={() => moveField(field.id, "down")}
                            disabled={index === filteredFields.length - 1 || actionLoading}
                            className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">
                          <span className="font-medium">النوع:</span>{" "}
                          {fieldTypes.find((t) => t.value === field.type)?.label ||
                            field.type}
                        </p>
                        {field.placeholder && (
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">النص التوضيحي:</span>{" "}
                            {field.placeholder}
                          </p>
                        )}
                        <p className="text-sm text-gray-600">
                          <span className="font-medium">مطلوب:</span>{" "}
                          {field.required ? "نعم" : "لا"}
                        </p>
                        <p className="text-sm text-gray-600">
                          <span className="font-medium">نوع التأشيرة:</span>{" "}
                          {field.visaId
                            ? visas.find((v) => v.id === field.visaId)?.title || "غير معروف"
                            : "جميع التأشيرات"}
                        </p>
                      </div>
                      <div className="flex gap-2 justify-end mt-2">
                        <button
                          className="bg-yellow-400 text-white cursor-pointer px-3 py-1 rounded hover:bg-yellow-500"
                          onClick={() => handleEdit(field)}
                        >
                          تعديل
                        </button>
                        <button
                          className="bg-red-500 text-white px-3 cursor-pointer py-1 rounded hover:bg-red-600"
                          onClick={() => handleDelete(field)}
                          disabled={actionLoading}
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </>
      )}
      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-lg relative overflow-y-auto max-h-[90vh]">
            <button
              className="cursor-pointer absolute top-2 left-2 text-gray-500 hover:text-gray-700 cursor-pointer"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>
            <h2 className="text-xl font-bold mb-6 text-[hsl(173,100%,25%)]">
              {editingField ? "تعديل الحقل" : "إضافة حقل جديد"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block mb-1 font-medium">اسم الحقل *</label>
                <input
                  name="label"
                  value={formData.label}
                  onChange={handleInputChange}
                  type="text"
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">نوع الحقل *</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                  required
                >
                  {fieldTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              {formData.type !== "price" && formData.type !== "info" && (
                <div>
                  <label className="block mb-1 font-medium">النص التوضيحي</label>
                  <input
                    name="placeholder"
                    value={formData.placeholder}
                    onChange={handleInputChange}
                    type="text"
                    className="w-full p-2 border rounded"
                  />
                </div>
              )}
              {(formData.type === "price" || formData.type === "info") && (
                <div>
                  <label className="block mb-1 font-medium">
                    {formData.type === "price" ? "القيمة (السعر)" : "القيمة (المعلومة)"} *
                  </label>
                  {formData.type === "price" ? (
                    <input
                      name="defaultValue"
                      value={formData.defaultValue}
                      onChange={handleInputChange}
                      type="number"
                      min="0"
                      step="0.01"
                      className="w-full p-2 border rounded"
                      required
                      placeholder="أدخل السعر"
                    />
                  ) : (
                    <textarea
                      name="defaultValue"
                      value={formData.defaultValue}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full p-2 border rounded"
                      required
                      placeholder="أدخل المعلومة"
                    />
                  )}
                </div>
              )}
              <div>
                <label className="block mb-1 font-medium">الترتيب</label>
                <input
                  name="order"
                  value={formData.order}
                  onChange={handleInputChange}
                  type="number"
                  min="1"
                  className="w-full p-2 border rounded"
                />
              </div>
              <div className="flex items-center">
                <input
                  name="required"
                  type="checkbox"
                  checked={formData.required}
                  onChange={handleInputChange}
                  className="ml-2"
                />
                <label className="font-medium">حقل مطلوب</label>
              </div>
              {error && <div className="text-center text-red-600">{error}</div>}
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  className="px-6 py-2 bg-gray-200 rounded hover:bg-gray-300 cursor-pointer"
                  onClick={() => setShowForm(false)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="cursor-pointer px-6 py-2 rounded bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,20%)]"
                  disabled={actionLoading}
                >
                  {actionLoading
                    ? "جاري الحفظ..."
                    : editingField
                    ? "تحديث"
                    : "إضافة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminVisaFormFields;
