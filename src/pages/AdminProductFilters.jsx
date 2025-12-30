import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  addDoc,
  updateDoc,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { FaPlus, FaEdit, FaTrash, FaSave, FaTimes, FaArrowUp, FaArrowDown } from "react-icons/fa";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";

const productCategories = [
  { value: "umrah_domestic", label: "عمرة الداخل" },
  { value: "umrah_international", label: "عمرة الخارج" },
  { value: "hajj_domestic", label: "حج الداخل" },
  { value: "hajj_international", label: "حج الخارج" },
  { value: "flight", label: "طيران" },
  { value: "hotel", label: "فنادق" },
  { value: "attraction", label: "جولات" },
  { value: "visa", label: "تأشيرات" },
  { value: "transportation", label: "نقل" },
  { value: "store", label: "متجر" },
];

// Helper function to generate field name from Arabic label
const generateFieldName = (label) => {
  // Normalize label for comparison (remove extra spaces, colons, etc.)
  const normalizedLabel = label.trim().replace(/[:،\s]/g, "");

  // Convert Arabic to a simple field name
  const arabicToEnglish = {
    الدولة: "country",
    المحافظة: "province",
    الوجهة: "destination",
    المستوى: "level",
    "مدة البرنامج": "duration",
    السعر: "price",
    سعر: "price",
    المدة: "duration",
    التصنيف: "classification",
    الشارة: "badge",
    شارة: "badge",
  };

  // Check if normalized label matches any key (case-insensitive for Arabic)
  const labelLower = normalizedLabel.toLowerCase();
  for (const [key, value] of Object.entries(arabicToEnglish)) {
    if (key.replace(/[:،\s]/g, "").toLowerCase() === labelLower) {
      return value;
    }
  }

  // Check if label contains "السعر" or "سعر"
  if (labelLower.includes("السعر") || labelLower.includes("سعر") || labelLower.includes("price")) {
    return "price";
  }

  // Check if label contains "شارة" or "badge"
  if (labelLower.includes("شارة") || labelLower.includes("badge")) {
    return "badge";
  }

  return arabicToEnglish[label] || label.toLowerCase().replace(/\s+/g, "_");
};

const AdminProductFilters = () => {
  const [filters, setFilters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [editingId, setEditingId] = useState(null);
  const { currentUser } = useAuth();
  const navigate = useNavigate();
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

      // User has permission, fetch data
      fetchFilters();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchFilters = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "productFilters"));
      const filtersData = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        // Convert options to strings for editing (if they are objects, extract label)
        const optionsForEdit = (data.options || []).map((opt) => {
          if (typeof opt === "string") {
            return opt;
          } else if (opt && typeof opt === "object") {
            return opt.label || opt.value || "";
          }
          return "";
        });
        return {
          id: doc.id,
          name: data.name || "",
          label: data.label || "",
          category: data.category || "",
          options: optionsForEdit,
          order: data.order || 0,
          isActive: data.isActive !== undefined ? data.isActive : true,
        };
      });
      // Sort by category, then by order
      filtersData.sort((a, b) => {
        if (a.category !== b.category) {
          return a.category.localeCompare(b.category);
        }
        return (a.order || 0) - (b.order || 0);
      });
      setFilters(filtersData);
    } catch (err) {
      console.error("Error fetching filters:", err);
      setError("فشل في تحميل الفلاتر.");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    const newFilter = {
      id: `new-${Date.now()}`,
      label: "",
      category: "",
      options: [],
      order: filters.length + 1,
      isActive: true,
    };
    setFilters([...filters, newFilter]);
    setEditingId(newFilter.id);
  };

  const handleEdit = (id) => {
    setEditingId(id);
    setError("");
  };

  const handleCancel = () => {
    setEditingId(null);
    fetchFilters(); // Reload to reset any unsaved changes
  };

  const handleAddOption = (filterId) => {
    setFilters(
      filters.map((filter) =>
        filter.id === filterId
          ? { ...filter, options: [...filter.options, ""] }
          : filter
      )
    );
  };

  const handleRemoveOption = (filterId, optionIndex) => {
    setFilters(
      filters.map((filter) =>
        filter.id === filterId
          ? {
              ...filter,
              options: filter.options.filter((_, idx) => idx !== optionIndex),
            }
          : filter
      )
    );
  };

  const handleOptionChange = (filterId, optionIndex, value) => {
    setFilters(
      filters.map((filter) =>
        filter.id === filterId
          ? {
              ...filter,
              options: filter.options.map((opt, idx) =>
                idx === optionIndex ? value : opt
              ),
            }
          : filter
      )
    );
  };

  const handleSave = async (filter) => {
    // Validation
    if (!filter.label || !filter.label.trim()) {
      setError("عنوان الفلتر مطلوب");
      return;
    }
    if (!filter.category) {
      setError("الفئة مطلوبة");
      return;
    }

    // Generate field name from label first
    const fieldName = generateFieldName(filter.label.trim());

    // Handle options - they can be strings or objects
    const validOptions = filter.options
      .map((opt) => {
        if (typeof opt === "string") {
          return opt.trim();
        } else if (opt && typeof opt === "object") {
          return (opt.label || opt.value || "").trim();
        }
        return "";
      })
      .filter((opt) => opt.length > 0);

    // Check if this is a price filter - price filter doesn't need options
    const isPriceFilter = fieldName === "price" ||
                         filter.label.toLowerCase().includes("السعر") ||
                         filter.label.toLowerCase().includes("سعر");

    // Check if this is a badge filter - badge filter needs options (badge texts)
    const isBadgeFilter = fieldName === "badge" ||
                          filter.label.toLowerCase().includes("شارة") ||
                          filter.label.toLowerCase().includes("badge");

    if (!isPriceFilter && validOptions.length === 0) {
      setError("يجب إضافة خيار واحد على الأقل");
      return;
    }

    setError("");
    try {

      // Check if this is a price filter
      const isPriceFilter = fieldName === "price" ||
                           filter.label.toLowerCase().includes("السعر") ||
                           filter.label.toLowerCase().includes("سعر");

      // Check if this is a badge filter
      const isBadgeFilter = fieldName === "badge" ||
                           filter.label.toLowerCase().includes("شارة") ||
                           filter.label.toLowerCase().includes("badge");

      // Convert options to array of {value, label}
      // For price filter, we don't need options - it works automatically from product.price
      // For badge filter, use the badge text options provided by admin
      let options = [];
      if (isPriceFilter) {
        options = [];
      } else if (isBadgeFilter) {
        // Use badge text options provided by admin (these will match product.badge)
        options = validOptions.map((opt) => ({
          value: opt, // Keep the original badge text as value
          label: opt, // Use the badge text as label
        }));
      } else {
        options = validOptions.map((opt) => ({
          value: opt.toLowerCase().replace(/\s+/g, "_"),
          label: opt,
        }));
      }

      const filterData = {
        name: fieldName,
        label: filter.label.trim(),
        category: filter.category,
        type: isPriceFilter ? "range" : "select", // Price filter is range, others are select
        options: options,
        order: parseInt(filter.order) || 0,
        isActive: filter.isActive !== undefined ? filter.isActive : true,
        updatedAt: new Date().toISOString(),
      };

      if (filter.id && filter.id.startsWith("new-")) {
        // New filter
        await addDoc(collection(db, "productFilters"), {
          ...filterData,
          createdAt: new Date().toISOString(),
        });
        setToast("تم إضافة الفلتر بنجاح!");
      } else if (filter.id) {
        // Update existing
        await updateDoc(doc(db, "productFilters", filter.id), filterData);
        setToast("تم تحديث الفلتر بنجاح!");
      } else {
        setError("خطأ: معرف الفلتر غير موجود");
        return;
      }

      setEditingId(null);
      fetchFilters();
    } catch (err) {
      console.error("Error saving filter:", err);
      setError(`فشل في حفظ الفلتر: ${err.message}`);
    }
  };

  const handleDelete = async (filterId) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الفلتر؟")) {
      return;
    }
    try {
      if (!filterId.startsWith("new-")) {
        await deleteDoc(doc(db, "productFilters", filterId));
      }
      setFilters(filters.filter((f) => f.id !== filterId));
      setToast("تم حذف الفلتر بنجاح!");
    } catch (err) {
      console.error("Error deleting filter:", err);
      setError("فشل في حذف الفلتر.");
    }
  };

  const handleFieldChange = (id, field, value) => {
    setFilters(
      filters.map((filter) =>
        filter.id === id ? { ...filter, [field]: value } : filter
      )
    );
  };

  const handleMoveUp = async (filterId) => {
    const filterIndex = filters.findIndex((f) => f.id === filterId);
    if (filterIndex === -1 || filterIndex === 0) return;

    const currentFilter = filters[filterIndex];
    const previousFilter = filters[filterIndex - 1];

    // Only allow moving within the same category
    if (currentFilter.category !== previousFilter.category) return;

    // Swap orders
    const newOrder = previousFilter.order;
    const oldOrder = currentFilter.order;

    try {
      // Update both filters in Firestore
      if (!currentFilter.id.startsWith("new-")) {
        await updateDoc(doc(db, "productFilters", currentFilter.id), {
          order: newOrder,
          updatedAt: new Date().toISOString(),
        });
      }
      if (!previousFilter.id.startsWith("new-")) {
        await updateDoc(doc(db, "productFilters", previousFilter.id), {
          order: oldOrder,
          updatedAt: new Date().toISOString(),
        });
      }

      // Update local state
      setFilters(
        filters.map((filter) => {
          if (filter.id === filterId) {
            return { ...filter, order: newOrder };
          } else if (filter.id === previousFilter.id) {
            return { ...filter, order: oldOrder };
          }
          return filter;
        })
      );

      // Re-fetch to ensure consistency
      fetchFilters();
    } catch (err) {
      console.error("Error moving filter up:", err);
      setError("فشل في نقل الفلتر.");
    }
  };

  const handleMoveDown = async (filterId) => {
    const filterIndex = filters.findIndex((f) => f.id === filterId);
    if (filterIndex === -1 || filterIndex === filters.length - 1) return;

    const currentFilter = filters[filterIndex];
    const nextFilter = filters[filterIndex + 1];

    // Only allow moving within the same category
    if (currentFilter.category !== nextFilter.category) return;

    // Swap orders
    const newOrder = nextFilter.order;
    const oldOrder = currentFilter.order;

    try {
      // Update both filters in Firestore
      if (!currentFilter.id.startsWith("new-")) {
        await updateDoc(doc(db, "productFilters", currentFilter.id), {
          order: newOrder,
          updatedAt: new Date().toISOString(),
        });
      }
      if (!nextFilter.id.startsWith("new-")) {
        await updateDoc(doc(db, "productFilters", nextFilter.id), {
          order: oldOrder,
          updatedAt: new Date().toISOString(),
        });
      }

      // Update local state
      setFilters(
        filters.map((filter) => {
          if (filter.id === filterId) {
            return { ...filter, order: newOrder };
          } else if (filter.id === nextFilter.id) {
            return { ...filter, order: oldOrder };
          }
          return filter;
        })
      );

      // Re-fetch to ensure consistency
      fetchFilters();
    } catch (err) {
      console.error("Error moving filter down:", err);
      setError("فشل في نقل الفلتر.");
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getCategoryLabel = (category) => {
    return productCategories.find((c) => c.value === category)?.label || category;
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">إدارة فلاتر المنتجات</h1>
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded hover:bg-[hsl(173,100%,20%)] cursor-pointer"
          >
            <FaPlus />
            <span>إضافة فلتر جديد</span>
          </button>
        </div>

        {toast && (
          <div className="mb-4 p-4 bg-green-100 text-green-700 rounded">{toast}</div>
        )}
        {error && <div className="mb-4 p-4 bg-red-100 text-red-700 rounded">{error}</div>}

        {loading ? (
          <div className="text-center py-20">جاري التحميل...</div>
        ) : filters.length === 0 ? (
          <div className="text-center py-20 text-gray-500">لا توجد فلاتر حالياً.</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    عنوان الفلتر
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    الفئة
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    الخيارات
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    الترتيب
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    الحالة
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filters.map((filter) => {
                  const isEditing = editingId === filter.id;
                  const displayOptions = Array.isArray(filter.options)
                    ? filter.options.map((opt) => (typeof opt === "string" ? opt : opt.label || opt.value)).join("، ")
                    : "";

                  return (
                    <tr key={filter.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">
                        {isEditing ? (
                          <input
                            type="text"
                            value={filter.label}
                            onChange={(e) =>
                              handleFieldChange(filter.id, "label", e.target.value)
                            }
                            placeholder="مثال: الدولة"
                            className="w-full p-2 border rounded"
                          />
                        ) : (
                          <span className="font-medium">{filter.label || "-"}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {isEditing ? (
                          <select
                            value={filter.category}
                            onChange={(e) =>
                              handleFieldChange(filter.id, "category", e.target.value)
                            }
                            className="w-full p-2 border rounded"
                          >
                            <option value="">اختر الفئة</option>
                            {productCategories.map((cat) => (
                              <option key={cat.value} value={cat.value}>
                                {cat.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          getCategoryLabel(filter.category)
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {isEditing ? (
                          <div className="space-y-2 min-w-[300px]">
                            {(() => {
                              // Check if this is a price filter
                              const fieldName = generateFieldName(filter.label.trim());
                              const isPriceFilter = fieldName === "price" ||
                                                   filter.label.toLowerCase().includes("السعر") ||
                                                   filter.label.toLowerCase().includes("سعر");

                              // Check if this is a badge filter
                              const isBadgeFilter = fieldName === "badge" ||
                                                   filter.label.toLowerCase().includes("شارة") ||
                                                   filter.label.toLowerCase().includes("badge");

                              if (isPriceFilter) {
                                return (
                                  <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
                                    <strong>ملاحظة:</strong> فلتر السعر يعمل تلقائياً من سعر المنتج ولا يحتاج إلى خيارات. سيظهر للمستخدمين كمدى سعر (من - إلى).
                                  </div>
                                );
                              }

                              if (isBadgeFilter) {
                                return (
                                  <>
                                    <div className="p-3 bg-green-50 border border-green-200 rounded text-xs text-green-800 mb-3">
                                      <strong>ملاحظة:</strong> فلتر الشارة يعمل تلقائياً من نص الشارة. أضف نصوص الشارات التي تريد أن يبحث عنها المستخدمون (مثل: الأكثر مبيعاً، خصم، جديد، عرض توفير، إلخ).
                                    </div>
                                    {filter.options.map((option, idx) => {
                                      const optionValue = typeof option === "string" ? option : option.label || option.value;
                                      return (
                                        <div key={idx} className="flex gap-2 items-center">
                                          <input
                                            type="text"
                                            value={optionValue}
                                            onChange={(e) =>
                                              handleOptionChange(filter.id, idx, e.target.value)
                                            }
                                            placeholder={`نص الشارة ${idx + 1} (مثل: الأكثر مبيعاً)`}
                                            className="flex-1 p-2 border rounded text-sm"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveOption(filter.id, idx)}
                                            className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 cursor-pointer text-sm"
                                          >
                                            <FaTimes />
                                          </button>
                                        </div>
                                      );
                                    })}
                                    <button
                                      type="button"
                                      onClick={() => handleAddOption(filter.id)}
                                      className="w-full px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 cursor-pointer text-sm flex items-center justify-center gap-2"
                                    >
                                      <FaPlus />
                                      <span>إضافة نص شارة</span>
                                    </button>
                                  </>
                                );
                              }

                              return (
                                <>
                                  {filter.options.map((option, idx) => {
                                    const optionValue = typeof option === "string" ? option : option.label || option.value;
                                    return (
                                      <div key={idx} className="flex gap-2 items-center">
                                        <input
                                          type="text"
                                          value={optionValue}
                                          onChange={(e) =>
                                            handleOptionChange(filter.id, idx, e.target.value)
                                          }
                                          placeholder={`خيار ${idx + 1}`}
                                          className="flex-1 p-2 border rounded text-sm"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveOption(filter.id, idx)}
                                          className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 cursor-pointer text-sm"
                                        >
                                          <FaTimes />
                                        </button>
                                      </div>
                                    );
                                  })}
                                  <button
                                    type="button"
                                    onClick={() => handleAddOption(filter.id)}
                                    className="w-full px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 cursor-pointer text-sm flex items-center justify-center gap-2"
                                  >
                                    <FaPlus />
                                    <span>إضافة خيار</span>
                                  </button>
                                </>
                              );
                            })()}
                          </div>
                        ) : (
                          <div className="text-xs text-gray-600 max-w-xs">
                            {(() => {
                              // Check if this is a price filter
                              const fieldName = generateFieldName(filter.label.trim());
                              const isPriceFilter = fieldName === "price" ||
                                                   filter.label.toLowerCase().includes("السعر") ||
                                                   filter.label.toLowerCase().includes("سعر");

                              // Check if this is a badge filter
                              const isBadgeFilter = fieldName === "badge" ||
                                                   filter.label.toLowerCase().includes("شارة") ||
                                                   filter.label.toLowerCase().includes("badge");

                              if (isPriceFilter) {
                                return "يعمل تلقائياً من سعر المنتج";
                              }

                              if (isBadgeFilter) {
                                return "يعمل تلقائياً من نص الشارة";
                              }

                              return displayOptions || "-";
                            })()}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {isEditing ? (
                          <input
                            type="number"
                            value={filter.order}
                            onChange={(e) =>
                              handleFieldChange(filter.id, "order", parseInt(e.target.value) || 0)
                            }
                            className="w-20 p-2 border rounded"
                            min="0"
                          />
                        ) : (
                          filter.order || 0
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {isEditing ? (
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={filter.isActive}
                              onChange={(e) =>
                                handleFieldChange(filter.id, "isActive", e.target.checked)
                              }
                              className="cursor-pointer"
                            />
                            <span className="text-xs">نشط</span>
                          </label>
                        ) : (
                          <span
                            className={`px-2 py-1 rounded text-xs ${
                              filter.isActive
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {filter.isActive ? "نشط" : "غير نشط"}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        <div className="flex gap-2 items-center">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleSave(filter)}
                                className="text-green-600 hover:text-green-800 cursor-pointer"
                                title="حفظ"
                              >
                                <FaSave />
                              </button>
                              <button
                                onClick={handleCancel}
                                className="text-gray-600 hover:text-gray-800 cursor-pointer"
                                title="إلغاء"
                              >
                                <FaTimes />
                              </button>
                            </>
                          ) : (
                            <>
                              {/* Move Up Button */}
                              {(() => {
                                const filterIndex = filters.findIndex((f) => f.id === filter.id);
                                const canMoveUp =
                                  filterIndex > 0 &&
                                  filters[filterIndex - 1]?.category === filter.category;
                                return (
                                  <button
                                    onClick={() => handleMoveUp(filter.id)}
                                    disabled={!canMoveUp}
                                    className={`cursor-pointer ${
                                      canMoveUp
                                        ? "text-blue-600 hover:text-blue-800"
                                        : "text-gray-300 cursor-not-allowed"
                                    }`}
                                    title="نقل للأعلى"
                                  >
                                    <FaArrowUp />
                                  </button>
                                );
                              })()}
                              {/* Move Down Button */}
                              {(() => {
                                const filterIndex = filters.findIndex((f) => f.id === filter.id);
                                const canMoveDown =
                                  filterIndex < filters.length - 1 &&
                                  filters[filterIndex + 1]?.category === filter.category;
                                return (
                                  <button
                                    onClick={() => handleMoveDown(filter.id)}
                                    disabled={!canMoveDown}
                                    className={`cursor-pointer ${
                                      canMoveDown
                                        ? "text-blue-600 hover:text-blue-800"
                                        : "text-gray-300 cursor-not-allowed"
                                    }`}
                                    title="نقل للأسفل"
                                  >
                                    <FaArrowDown />
                                  </button>
                                );
                              })()}
                              <button
                                onClick={() => handleEdit(filter.id)}
                                className="text-blue-600 hover:text-blue-800 cursor-pointer"
                                title="تعديل"
                              >
                                <FaEdit />
                              </button>
                              <button
                                onClick={() => handleDelete(filter.id)}
                                className="text-red-600 hover:text-red-800 cursor-pointer"
                                title="حذف"
                              >
                                <FaTrash />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-bold text-blue-900 mb-2">كيفية الاستخدام:</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>
              <strong>عنوان الفلتر:</strong> النص الذي يظهر للمستخدم (مثال: الدولة، المحافظة، الوجهة)
            </li>
            <li>
              <strong>الخيارات:</strong> اضغط "إضافة خيار" ثم اكتب كل خيار في حقل منفصل
            </li>
            <li>
              <strong>ملاحظة:</strong> النظام يربط الفلتر تلقائياً بحقل المنتج بناءً على العنوان
            </li>
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminProductFilters;
