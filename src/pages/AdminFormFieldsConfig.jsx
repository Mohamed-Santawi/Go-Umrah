import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { FaPlus, FaTrash, FaEdit, FaSave, FaTimes } from "react-icons/fa";

const AdminFormFieldsConfig = ({ category }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [showAddField, setShowAddField] = useState(false);

  // Category configurations
  const categoryConfigs = {
    trip: {
      title: "حقول نموذج حجز الرحلات",
      description: "تخصيص حقول النماذج لصفحات حجز الرحلات والعمرة",
      collection: "tripFormFields",
    },
    hotel: {
      title: "حقول نموذج حجز الفنادق",
      description: "تخصيص حقول النماذج لصفحات حجز الفنادق",
      collection: "hotelFormFields",
    },
    store: {
      title: "حقول نموذج المتجر",
      description: "تخصيص حقول النماذج لصفحات المتجر",
      collection: "storeFormFields",
    },
    attraction: {
      title: "حقول نموذج المزارات",
      description: "تخصيص حقول النماذج لصفحات المزارات والجولات",
      collection: "attractionFormFields",
    },
    transportation: {
      title: "حقول نموذج المواصلات",
      description: "تخصيص حقول النماذج لصفحات حجز المواصلات",
      collection: "transportationFormFields",
    },
    flight: {
      title: "حقول نموذج الطيران",
      description: "تخصيص حقول النماذج لصفحات حجز الطيران",
      collection: "flightFormFields",
    },
    visa: {
      title: "حقول نموذج التأشيرات",
      description: "تخصيص حقول النماذج لصفحات طلب التأشيرات",
      collection: "visaFormFields",
    },
  };

  const fieldTypes = [
    { value: "text", label: "حقل كتابي", icon: "📝" },
    { value: "number", label: "حقل رقم", icon: "🔢" },
    { value: "email", label: "البريد الإلكتروني", icon: "📧" },
    { value: "tel", label: "رقم الهاتف", icon: "📞" },
    { value: "date", label: "حقل تاريخ", icon: "📅" },
    { value: "time", label: "حقل وقت", icon: "⏰" },
    { value: "select", label: "قائمة", icon: "📋" },
    { value: "radio", label: "خيارات متعددة", icon: "🔘" },
    { value: "checkbox", label: "خانات اختيار", icon: "☑️" },
    { value: "textarea", label: "نص طويل", icon: "📄" },
    { value: "file", label: "رفع ملف", icon: "📁" },
    { value: "image", label: "رفع صورة", icon: "🖼️" },
  ];

  const adminFieldTypes = [
    { value: "admin_text", label: "حقل نص للمدير", icon: "📝" },
    { value: "admin_number", label: "حقل رقم للمدير", icon: "🔢" },
    { value: "admin_price", label: "حقل سعر للمدير", icon: "💰" },
    { value: "admin_discount", label: "حقل خصم للمدير", icon: "🏷️" },
    { value: "admin_notes", label: "ملاحظات المدير", icon: "📝" },
    { value: "admin_status", label: "حالة الطلب", icon: "📊" },
    { value: "admin_select", label: "قائمة للمدير", icon: "📋" },
    { value: "admin_date", label: "تاريخ للمدير", icon: "📅" },
    { value: "admin_button", label: "زر للمدير", icon: "🔘" },
  ];

  const config = categoryConfigs[category] || categoryConfigs.trip; // Fallback to trip if category is invalid

  useEffect(() => {
    if (!currentUser || currentUser.email !== "taw3iaaa@gmail.com") {
      navigate("/admin/login");
      return;
    }
    loadFields();
  }, [currentUser, navigate, category]);

  const loadFields = async () => {
    try {
      setLoading(true);
      if (!config || !config.collection) {
        console.error("Invalid category configuration:", category);
        setFields([]);
        return;
      }
      const configDoc = await getDoc(doc(db, config.collection, "config"));
      if (configDoc.exists()) {
        setFields(configDoc.data().fields || []);
      } else {
        setFields([]);
      }
    } catch (error) {
      console.error("Error loading fields:", error);
      setFields([]);
    } finally {
      setLoading(false);
    }
  };

  const saveFields = async () => {
    try {
      setSaving(true);
      if (!config || !config.collection) {
        alert("خطأ في إعدادات الفئة");
        return;
      }
      await setDoc(doc(db, config.collection, "config"), {
        fields,
        updatedAt: new Date().toISOString(),
        updatedBy: currentUser.email,
      });
      alert("تم حفظ الحقول بنجاح");
    } catch (error) {
      console.error("Error saving fields:", error);
      alert("حدث خطأ أثناء حفظ الحقول");
    } finally {
      setSaving(false);
    }
  };

  const addField = (selectedType = "text") => {
    const newField = {
      id: Date.now().toString(),
      label: "",
      type: selectedType,
      required: false,
      placeholder: "",
      options: [],
      validation: "",
      order: fields.length + 1,
      isAdminField: selectedType.startsWith("admin_"), // Mark admin fields
    };
    setFields([...fields, newField]);
    setEditingField(newField.id);
    setShowAddField(false);
  };

  const updateField = (fieldId, updates) => {
    setFields(
      fields.map((field) =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
    );
  };

  const deleteField = (fieldId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الحقل؟")) {
      setFields(fields.filter((field) => field.id !== fieldId));
    }
  };

  const addOption = (fieldId) => {
    const field = fields.find((f) => f.id === fieldId);
    if (field) {
      const newOption = {
        label: "",
        value: "",
        extra: 0,
      };
      updateField(fieldId, {
        options: [...(field.options || []), newOption],
      });
    }
  };

  const updateOption = (fieldId, optionIndex, updates) => {
    const field = fields.find((f) => f.id === fieldId);
    if (field) {
      const newOptions = [...field.options];
      newOptions[optionIndex] = { ...newOptions[optionIndex], ...updates };
      updateField(fieldId, { options: newOptions });
    }
  };

  const deleteOption = (fieldId, optionIndex) => {
    const field = fields.find((f) => f.id === fieldId);
    if (field) {
      const newOptions = field.options.filter(
        (_, index) => index !== optionIndex
      );
      updateField(fieldId, { options: newOptions });
    }
  };

  const moveField = (fieldId, direction) => {
    const currentIndex = fields.findIndex((f) => f.id === fieldId);
    if (
      (direction === "up" && currentIndex > 0) ||
      (direction === "down" && currentIndex < fields.length - 1)
    ) {
      const newFields = [...fields];
      const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      [newFields[currentIndex], newFields[newIndex]] = [
        newFields[newIndex],
        newFields[currentIndex],
      ];
      setFields(newFields);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
            {config.title}
          </h1>
          <p className="text-gray-600">{config.description}</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)]">
              الحقول المخصصة ({fields.length})
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setShowAddField(true)}
                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
              >
                <FaPlus /> إضافة حقل جديد
              </button>
              <button
                onClick={saveFields}
                disabled={saving}
                className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <FaSave /> {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </button>
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg mb-4">لا توجد حقول مخصصة</p>
              <button
                onClick={() => setShowAddField(true)}
                className="bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors"
              >
                إضافة أول حقل
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">
                        #{index + 1}
                      </span>
                      <span className="font-semibold">
                        {field.type === "admin_button"
                          ? field.label || "زر بدون عنوان"
                          : field.label || "حقل بدون عنوان"}
                      </span>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {fieldTypes.find((t) => t.value === field.type)
                          ?.label ||
                          adminFieldTypes.find((t) => t.value === field.type)
                            ?.label}
                      </span>
                      {field.isAdminField && (
                        <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                          للمدير
                        </span>
                      )}
                      {field.required && (
                        <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                          مطلوب
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => moveField(field.id, "up")}
                        disabled={index === 0}
                        className="p-1 text-gray-500 hover:text-[hsl(173,100%,25%)] disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => moveField(field.id, "down")}
                        disabled={index === fields.length - 1}
                        className="p-1 text-gray-500 hover:text-[hsl(173,100%,25%)] disabled:opacity-30"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() =>
                          setEditingField(
                            editingField === field.id ? null : field.id
                          )
                        }
                        className="p-1 text-blue-600 hover:text-blue-800"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => deleteField(field.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>

                  {editingField === field.id && (
                    <div className="bg-white p-4 rounded-lg border border-gray-200 mt-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* For admin_button, show label and placeholder fields */}
                        {field.type === "admin_button" ? (
                          <>
                            <div className="col-span-2 bg-blue-50 p-3 rounded-lg border border-blue-200 mb-4">
                              <p className="text-blue-700 text-sm">
                                <strong>ملاحظة:</strong> سيتم إدارة نص الزر
                                والرابط والحالة من صفحة "قيم حقول المدير"
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                عنوان الزر
                              </label>
                              <input
                                type="text"
                                value={field.label || ""}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    label: e.target.value,
                                  })
                                }
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                placeholder="مثال: 200 ر.س"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                النص التوضيحي (اختياري)
                              </label>
                              <input
                                type="text"
                                value={field.placeholder || ""}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    placeholder: e.target.value,
                                  })
                                }
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                placeholder="نص توضيحي للحقل (اختياري)"
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                عنوان الحقل
                              </label>
                              <input
                                type="text"
                                value={field.label}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    label: e.target.value,
                                  })
                                }
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                placeholder="مثال: اسم العميل"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                نوع الحقل
                              </label>
                              <select
                                value={field.type}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    type: e.target.value,
                                    isAdminField:
                                      e.target.value.startsWith("admin_"),
                                  })
                                }
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                              >
                                <optgroup label="حقول المستخدم">
                                  {fieldTypes.map((type) => (
                                    <option key={type.value} value={type.value}>
                                      {type.icon} {type.label}
                                    </option>
                                  ))}
                                </optgroup>
                                <optgroup label="حقول المدير">
                                  {adminFieldTypes.map((type) => (
                                    <option key={type.value} value={type.value}>
                                      {type.icon} {type.label}
                                    </option>
                                  ))}
                                </optgroup>
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                النص التوضيحي
                              </label>
                              <input
                                type="text"
                                value={field.placeholder || ""}
                                onChange={(e) =>
                                  updateField(field.id, {
                                    placeholder: e.target.value,
                                  })
                                }
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                placeholder="نص توضيحي للحقل"
                              />
                            </div>
                            <div className="flex items-center">
                              <label className="flex items-center">
                                <input
                                  type="checkbox"
                                  checked={field.required}
                                  onChange={(e) =>
                                    updateField(field.id, {
                                      required: e.target.checked,
                                    })
                                  }
                                  className="mr-2"
                                />
                                <span className="text-sm font-medium text-gray-700">
                                  حقل مطلوب
                                </span>
                              </label>
                            </div>
                          </>
                        )}
                      </div>

                      {(field.type === "select" ||
                        field.type === "radio" ||
                        field.type === "checkbox") && (
                        <div className="mt-4">
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-gray-700">
                              الخيارات
                            </label>
                            <button
                              onClick={() => addOption(field.id)}
                              className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                            >
                              <FaPlus className="inline mr-1" /> إضافة خيار
                            </button>
                          </div>
                          <div className="space-y-2">
                            {(field.options || []).map(
                              (option, optionIndex) => (
                                <div
                                  key={optionIndex}
                                  className="flex gap-2 items-center"
                                >
                                  <input
                                    type="text"
                                    value={option.label}
                                    onChange={(e) =>
                                      updateOption(field.id, optionIndex, {
                                        label: e.target.value,
                                      })
                                    }
                                    className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                    placeholder="نص الخيار"
                                  />
                                  <input
                                    type="number"
                                    value={option.extra || 0}
                                    onChange={(e) =>
                                      updateOption(field.id, optionIndex, {
                                        extra: Number(e.target.value),
                                      })
                                    }
                                    className="w-20 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                                    placeholder="سعر إضافي"
                                  />
                                  <button
                                    onClick={() =>
                                      deleteOption(field.id, optionIndex)
                                    }
                                    className="p-2 text-red-600 hover:text-red-800"
                                  >
                                    <FaTrash />
                                  </button>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      <div className="mt-4 flex justify-end">
                        <button
                          onClick={() => setEditingField(null)}
                          className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                        >
                          <FaTimes /> إغلاق
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Field Modal */}
        {showAddField && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">إضافة حقل جديد</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    نوع الحقل
                  </label>
                  <select
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                    onChange={(e) => {
                      const selectedType = e.target.value;
                      if (selectedType) {
                        addField(selectedType);
                      }
                    }}
                  >
                    <option value="">اختر نوع الحقل</option>
                    <optgroup label="حقول المستخدم">
                      {fieldTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.icon} {type.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="حقول المدير">
                      {adminFieldTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.icon} {type.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddField(false)}
                    className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminFormFieldsConfig;
