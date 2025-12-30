import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { getFormFields } from "../services/formFieldsApi";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useLocation } from "react-router-dom";
import {
  getAdminFieldValues,
  saveAdminFieldValues,
} from "../services/adminFieldValuesApi";
import { FaPlus, FaSave, FaTimes, FaEdit, FaEye } from "react-icons/fa";

const AdminFieldValues = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("trip");
  const [selectedVisaType, setSelectedVisaType] = useState("");
  const [visaTypes, setVisaTypes] = useState([]);
  const [adminFields, setAdminFields] = useState([]);
  const [fieldValues, setFieldValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedValues, setSavedValues] = useState([]);

  const categories = [
    { value: "trip", label: "رحلات العمرة", icon: "🛫" },
    { value: "hotel", label: "الفنادق", icon: "🏨" },
    { value: "store", label: "المتجر", icon: "🛍️" },
    { value: "attraction", label: "المزارات", icon: "🗺️" },
    { value: "transportation", label: "المواصلات", icon: "🚌" },
    { value: "flight", label: "الطيران", icon: "✈️" },
    { value: "visa", label: "التأشيرات", icon: "📋" },
  ];

  const location = useLocation();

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

      // User has permission, load data
      loadAdminFields();
      loadSavedValues();
      if (selectedCategory === "visa") {
        loadVisaTypes();
      }
    });

    return () => unsubscribe();
  }, [navigate, location.pathname, selectedCategory]);

  // Separate useEffect to handle visa type changes
  useEffect(() => {
    if (selectedCategory === "visa") {
      loadSavedValues();
    }
  }, [selectedVisaType]); // Only depend on selectedVisaType

  const loadAdminFields = async () => {
    try {
      setLoading(true);

      // For visa category, load fields from individual documents (like AdminVisaFormFields does)
      let fields = [];
      if (selectedCategory === "visa") {
        // Load fields from individual documents
        const basicFieldsQuery = await getDocs(
          collection(db, "visaFormFields")
        );
        const basicFieldsData = basicFieldsQuery.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((field) => field.id !== "config") // Exclude config document
          .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

        // Also load from config document if it exists
        const configDoc = await getDoc(doc(db, "visaFormFields", "config"));
        let customFieldsData = [];
        if (configDoc.exists()) {
          customFieldsData = configDoc.data().fields || [];
        }

        fields = [...basicFieldsData, ...customFieldsData];
      } else {
        // For other categories, use the standard getFormFields
        fields = await getFormFields(selectedCategory);
      }

      // Filter only admin fields, including price and info fields
      const adminOnlyFields = fields.filter(
        (field) =>
          field.isAdminField ||
          field.type?.startsWith("admin_") ||
          field.type === "price" ||
          field.type === "info"
      );
      setAdminFields(adminOnlyFields);

      // Initialize field values
      const initialValues = {};
      adminOnlyFields.forEach((field) => {
        initialValues[field.id || field.label] = "";
        // For admin_button type, also initialize URL and disabled fields
        if (field.type === "admin_button") {
          initialValues[`${field.id || field.label}_url`] = "";
          initialValues[`${field.id || field.label}_disabled`] = false;
        }
      });
      setFieldValues(initialValues);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadSavedValues = async () => {
    try {
      const values = await getAdminFieldValues(selectedCategory);

      // For visa category, filter by selected visa type
      if (selectedCategory === "visa" && selectedVisaType) {
        const filteredValues = values.filter(
          (value) => value.visaType === selectedVisaType
        );
        setSavedValues(filteredValues);
      } else {
        setSavedValues(values);
      }
    } catch (error) {
      setSavedValues([]);
    }
  };

  const loadVisaTypes = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "visas"));
      const visasData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setVisaTypes(visasData.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (error) {
      setVisaTypes([]);
    }
  };

  const handleFieldChange = (fieldId, value) => {
    setFieldValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleAddValues = async () => {
    try {
      setSaving(true);

      // Validate required fields
      const requiredFields = adminFields.filter((field) => field.required);
      for (const field of requiredFields) {
        const fieldId = field.id || field.label;
        if (
          !fieldValues[fieldId] ||
          fieldValues[fieldId].toString().trim() === ""
        ) {
          alert(`يرجى ملء الحقل المطلوب: ${field.label}`);
          return;
        }
      }

      // Validate visa type selection for visa category
      if (selectedCategory === "visa" && !selectedVisaType) {
        alert("يرجى اختيار نوع التأشيرة");
        return;
      }

      // Create new value entry
      const newValueEntry = {
        id: Date.now().toString(),
        category: selectedCategory,
        visaType: selectedCategory === "visa" ? selectedVisaType : null,
        values: { ...fieldValues },
        createdAt: new Date().toISOString(),
        createdBy: currentUser.email,
        isActive: true,
      };

      // Get the full list of values (not filtered)
      const allValues = await getAdminFieldValues(selectedCategory);

      // Add new value to the full list
      const updatedAllValues = [...allValues, newValueEntry];

      // Save the full updated list
      await saveAdminFieldValues(
        selectedCategory,
        updatedAllValues,
        currentUser.email
      );

      // Update the displayed values (filtered for current visa type)
      if (selectedCategory === "visa" && selectedVisaType) {
        const filteredValues = updatedAllValues.filter(
          (value) => value.visaType === selectedVisaType
        );
        setSavedValues(filteredValues);
      } else {
        setSavedValues(updatedAllValues);
      }

      // Clear form
      const initialValues = {};
      adminFields.forEach((field) => {
        initialValues[field.id || field.label] = "";
        // For admin_button type, also clear URL and disabled fields
        if (field.type === "admin_button") {
          initialValues[`${field.id || field.label}_url`] = "";
          initialValues[`${field.id || field.label}_disabled`] = false;
        }
      });
      setFieldValues(initialValues);

      alert("تم إضافة القيم بنجاح!");
    } catch (error) {
      alert("حدث خطأ أثناء إضافة القيم");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteValue = async (valueId) => {
    if (window.confirm("هل أنت متأكد من حذف هذه القيم؟")) {
      try {
        // Get the full list of values (not filtered)
        const allValues = await getAdminFieldValues(selectedCategory);

        // Remove the value from the full list
        const updatedAllValues = allValues.filter((v) => v.id !== valueId);

        // Save the full updated list
        await saveAdminFieldValues(
          selectedCategory,
          updatedAllValues,
          currentUser.email
        );

        // Update the displayed values (filtered for current visa type)
        if (selectedCategory === "visa" && selectedVisaType) {
          const filteredValues = updatedAllValues.filter(
            (value) => value.visaType === selectedVisaType
          );
          setSavedValues(filteredValues);
        } else {
          setSavedValues(updatedAllValues);
        }

        alert("تم حذف القيم بنجاح!");
      } catch (error) {
        alert("حدث خطأ أثناء حذف القيم");
      }
    }
  };

  const renderField = (field) => {
    const fieldId = field.id || field.label;
    const value = fieldValues[fieldId] || "";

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
      case "price":
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(fieldId, Number(e.target.value))}
            placeholder={field.placeholder || field.label}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
          />
        );

      case "info":
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            placeholder={field.placeholder || field.label}
            rows={3}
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

      case "admin_button":
        return (
          <div className="space-y-3">
            <input
              type="text"
              value={value}
              onChange={(e) => handleFieldChange(fieldId, e.target.value)}
              placeholder="نص الزر"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            />
            <input
              type="text"
              value={fieldValues[`${fieldId}_url`] || ""}
              onChange={(e) =>
                handleFieldChange(`${fieldId}_url`, e.target.value)
              }
              placeholder="رابط الزر (اختياري)"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
            />
            <div className="flex items-center">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={fieldValues[`${fieldId}_disabled`] || false}
                  onChange={(e) =>
                    handleFieldChange(`${fieldId}_disabled`, e.target.checked)
                  }
                  className="mr-2"
                />
                <span className="text-sm font-medium text-gray-700">
                  زر معطل
                </span>
              </label>
            </div>
          </div>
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
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
                إدارة قيم حقول المدير
              </h1>
              <p className="text-gray-600">
                إضافة وإدارة القيم المخصصة لحقول المدير في كل فئة
              </p>
            </div>
            <button
              onClick={() => navigate("/admin/field-values-demo")}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <FaEye /> تجربة العرض
            </button>
          </div>
        </div>

        {/* Category Selector */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-4">
            اختيار الفئة
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {categories.map((category) => (
              <button
                key={category.value}
                onClick={() => setSelectedCategory(category.value)}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  selectedCategory === category.value
                    ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,25%)] text-white"
                    : "border-gray-200 hover:border-[hsl(173,100%,25%)] hover:bg-gray-50"
                }`}
              >
                <div className="text-2xl mb-2">{category.icon}</div>
                <div className="text-sm font-semibold">{category.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add New Values */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-4">
              إضافة قيم جديدة -{" "}
              {categories.find((c) => c.value === selectedCategory)?.label}
            </h2>

            {adminFields.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p className="text-lg mb-4">
                  لا توجد حقول مدير مخصصة لهذه الفئة
                </p>
                <p className="text-sm">
                  اذهب إلى "تخصيص حقول النماذج" لإضافة حقول المدير أولاً
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddValues();
                }}
                className="space-y-4"
              >
                {adminFields.map((field, index) => (
                  <div key={field.id || index}>
                    <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                      {field.label}
                      {field.required && (
                        <span className="text-red-500 mr-1">*</span>
                      )}
                    </label>
                    {renderField(field)}
                    {field.placeholder && (
                      <p className="text-xs text-gray-500 mt-1">
                        {field.placeholder}
                      </p>
                    )}
                  </div>
                ))}

                {/* Visa Type Selection for Visa Category */}
                {selectedCategory === "visa" && (
                  <div>
                    <label className="block mb-2 font-semibold text-[hsl(173,100%,25%)]">
                      نوع التأشيرة <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedVisaType}
                      onChange={(e) => setSelectedVisaType(e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:outline-none"
                      required
                    >
                      <option value="">اختر نوع التأشيرة</option>
                      {visaTypes.map((visa) => (
                        <option key={visa.id} value={visa.title}>
                          {visa.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-[hsl(173,100%,25%)] text-white py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FaPlus /> {saving ? "جاري الإضافة..." : "إضافة القيم"}
                </button>
              </form>
            )}
          </div>

          {/* Saved Values */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-4">
              القيم المحفوظة
            </h2>

            {savedValues.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>لا توجد قيم محفوظة لهذه الفئة</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {savedValues.map((valueEntry) => (
                  <div
                    key={valueEntry.id}
                    className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="text-sm text-gray-500">
                          {new Date(valueEntry.createdAt).toLocaleDateString(
                            "ar-SA"
                          )}
                        </span>
                        {valueEntry.visaType && (
                          <div className="text-sm text-blue-600 font-semibold">
                            نوع التأشيرة: {valueEntry.visaType}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteValue(valueEntry.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <FaTimes />
                      </button>
                    </div>
                    <div className="space-y-1">
                      {Object.entries(valueEntry.values).map(
                        ([fieldId, value]) => {
                          const field = adminFields.find(
                            (f) => (f.id || f.label) === fieldId
                          );

                          // Skip URL and disabled fields for buttons as they're shown with the main field
                          if (
                            fieldId.endsWith("_url") ||
                            fieldId.endsWith("_disabled")
                          ) {
                            return null;
                          }

                          return (
                            <div key={fieldId} className="text-sm">
                              <span className="font-semibold text-gray-700">
                                {field?.label || fieldId}:
                              </span>
                              <span className="text-gray-600 mr-2">
                                {" "}
                                {value}
                              </span>
                              {/* Show URL and disabled state for buttons */}
                              {field?.type === "admin_button" && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {valueEntry.values[`${fieldId}_url`] && (
                                    <div>
                                      الرابط:{" "}
                                      {valueEntry.values[`${fieldId}_url`]}
                                    </div>
                                  )}
                                  {valueEntry.values[`${fieldId}_disabled`] && (
                                    <div>الحالة: معطل</div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminFieldValues;
