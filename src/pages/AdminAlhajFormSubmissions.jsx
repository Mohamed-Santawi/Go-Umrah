import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  query,
  getDocs,
  doc,
  deleteDoc,
  updateDoc,
  getDoc,
  orderBy,
  where,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { FaEye, FaTrash } from "react-icons/fa";
import { generateOrderId, calculateCreationOrder } from "../utils/orderUtils";
import { getFormFields } from "../services/formFieldsApi";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useLocation } from "react-router-dom";

const AdminAlhajFormSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("hajj_domestic"); // "hajj_domestic", "hajj_international"
  const [selectedSubmissions, setSelectedSubmissions] = useState([]);
  const [formFields, setFormFields] = useState([]);
  const [modalFormFields, setModalFormFields] = useState([]);
  const { currentUser } = useAuth();

  const navigate = useNavigate();

  // Status options
  const statusOptions = [
    {
      value: "pending",
      label: "قيد الانتظار",
      color: "text-yellow-600 bg-yellow-100",
    },

    {
      value: "completed",
      label: "مكتمل",
      color: "text-purple-600 bg-purple-100",
    },
    { value: "cancelled", label: "ملغي", color: "text-red-600 bg-red-100" },
  ];

  const loadFormFields = async () => {
    try {
      // Map category to correct form key
      let formKey;
      if (selectedCategory === "hajj_domestic") {
        formKey = "hajj-domestic";
      } else if (selectedCategory === "hajj_international") {
        formKey = "hajj-international";
      } else {
        formKey = `hajj-${selectedCategory}`;
      }

      const fields = await getFormFields(formKey);

      setFormFields(fields || []);
    } catch (error) {
      setFormFields([]);
    }
  };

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

      // User has permission, fetch submissions
      fetchSubmissions();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  useEffect(() => {
    if (currentUser && currentUser.email === "taw3iaaa@gmail.com") {
      loadFormFields();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, currentUser]);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      setError("");

      // First, let's check if the collection exists and what's in it
      const submissionsQuery = query(
        collection(db, "alhajFormSubmissions"),
        orderBy("createdAt", "desc")
      );

      const submissionsSnapshot = await getDocs(submissionsQuery);

      const submissionsData = submissionsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().status || "pending", // Default status
      }));

      // Calculate creation order and order ID for each submission
      const submissionsWithOrderInfo = await Promise.all(
        submissionsData.map(async (submission) => {
          // Get all Hajj bookings to calculate creation order (same logic as UserOrders.jsx)
          const allHajjBookingsQuery = query(
            collection(db, "bookings"),
            where("productType", "==", "trip"),
            where("isHajjProduct", "==", true)
          );
          const allHajjBookingsSnapshot = await getDocs(allHajjBookingsQuery);
          const allHajjBookings = allHajjBookingsSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          // Calculate creation order using the actual booking ID
          const creationOrder = calculateCreationOrder(
            submission.bookingId,
            allHajjBookings
          );

          // Generate order ID
          const orderId = generateOrderId(
            {
              productType: "trip",
              isHajjProduct: true,
              ...submission,
            },
            creationOrder
          );

          return {
            ...submission,
            creationOrder,
            orderId,
          };
        })
      );

      submissionsWithOrderInfo.forEach((submission, index) => {});

      if (submissionsWithOrderInfo.length === 0) {
        setError("لا توجد تقديمات في الوقت الحالي");
      } else {
        setError(""); // Clear any previous errors
      }

      setSubmissions(submissionsWithOrderInfo);
    } catch (err) {
      if (err.code === "permission-denied") {
        setError("لا تملك صلاحية الوصول لهذه البيانات");
      } else if (err.code === "not-found") {
        setError("المجموعة غير موجودة - تأكد من وجود بيانات التقديم");
      } else {
        setError(`حدث خطأ في تحميل البيانات: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubmission = async (submissionId) => {
    if (
      window.confirm(
        "هل أنت متأكد من حذف هذا التقديم؟ سيتم حذف جميع البيانات المرتبطة به."
      )
    ) {
      try {
        const submissionRef = doc(db, "alhajFormSubmissions", submissionId);
        await deleteDoc(submissionRef);

        // Update local state to remove the deleted submission
        setSubmissions((prevSubmissions) =>
          prevSubmissions.filter((submission) => submission.id !== submissionId)
        );

        // Show success message
        alert("تم حذف التقديم بنجاح");

        // Analytics will automatically update due to state change
      } catch (err) {
        setError("حدث خطأ في حذف التقديم");
        alert("حدث خطأ في حذف التقديم. الرجاء المحاولة مرة أخرى.");
      }
    }
  };

  const handleStatusChange = async (submissionId, newStatus) => {
    try {
      const submissionRef = doc(db, "alhajFormSubmissions", submissionId);

      // Get the submission to find the bookingId
      const submissionDoc = await getDoc(submissionRef);
      const submissionData = submissionDoc.data();

      // Update the submission status
      await updateDoc(submissionRef, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });

      // If status is "completed", also update the corresponding booking in bookings collection
      if (newStatus === "completed" && submissionData.bookingId) {
        try {
          const bookingRef = doc(db, "bookings", submissionData.bookingId);
          await updateDoc(bookingRef, {
            orderStatus: "completed",
            paymentStatus: "paid", // Also mark payment as paid when order is completed
            updatedAt: new Date().toISOString(),
          });
        } catch (bookingError) {
          console.error("Error updating booking status:", bookingError);
          // Don't fail the submission update if booking update fails
        }
      }

      // Also try to find booking by matching userId and productId if bookingId is not available
      if (newStatus === "completed" && !submissionData.bookingId && submissionData.userId && submissionData.productId) {
        try {
          // Find the matching booking
          const bookingsQuery = query(
            collection(db, "bookings"),
            where("userId", "==", submissionData.userId),
            where("productId", "==", submissionData.productId),
            where("productType", "==", "trip"),
            where("isHajjProduct", "==", true)
          );
          const bookingsSnapshot = await getDocs(bookingsQuery);

          if (!bookingsSnapshot.empty) {
            // Update the first matching booking
            const bookingDoc = bookingsSnapshot.docs[0];
            const bookingRef = doc(db, "bookings", bookingDoc.id);
            await updateDoc(bookingRef, {
              orderStatus: "completed",
              paymentStatus: "paid",
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (bookingError) {
          console.error("Error finding and updating booking:", bookingError);
          // Don't fail the submission update if booking update fails
        }
      }

      setSubmissions((prevSubmissions) =>
        prevSubmissions.map((submission) =>
          submission.id === submissionId
            ? { ...submission, status: newStatus }
            : submission
        )
      );

      alert("تم تحديث حالة الطلب بنجاح");
    } catch (err) {
      console.error("Error updating submission status:", err);
      setError("حدث خطأ في تحديث حالة الطلب");
    }
  };

  const handleViewDetails = async (submission) => {
    setSelectedSubmission(submission);
    setShowDetailsModal(true);

    // Load form fields for the submission's category
    const submissionCategory = submission.hajjCategory || "hajj_domestic";
    const formKey =
      submissionCategory === "hajj_domestic"
        ? "hajj-domestic"
        : "hajj-international";

    try {
      const fields = await getFormFields(formKey);
      setModalFormFields(fields || []);
    } catch (error) {
      setModalFormFields([]);
    }
  };

  const handleSelectSubmission = (submissionId) => {
    setSelectedSubmissions((prev) => {
      if (prev.includes(submissionId)) {
        return prev.filter((id) => id !== submissionId);
      } else {
        return [...prev, submissionId];
      }
    });
  };

  const handleSelectAll = () => {
    const filteredSubmissions = getFilteredSubmissions();
    if (selectedSubmissions.length === filteredSubmissions.length) {
      setSelectedSubmissions([]);
    } else {
      setSelectedSubmissions(filteredSubmissions.map((s) => s.id));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedSubmissions.length === 0) {
      alert("يرجى اختيار تقديم واحد على الأقل للحذف");
      return;
    }

    if (
      window.confirm(
        `هل أنت متأكد من حذف ${selectedSubmissions.length} تقديم؟ سيتم حذف جميع البيانات المرتبطة بها.`
      )
    ) {
      try {
        const deletePromises = selectedSubmissions.map((submissionId) =>
          deleteDoc(doc(db, "alhajFormSubmissions", submissionId))
        );

        await Promise.all(deletePromises);

        // Update local state
        setSubmissions((prev) =>
          prev.filter(
            (submission) => !selectedSubmissions.includes(submission.id)
          )
        );

        // Clear selection
        setSelectedSubmissions([]);

        alert(`تم حذف ${selectedSubmissions.length} تقديم بنجاح`);
      } catch (err) {
        setError("حدث خطأ في حذف التقديمات");
        alert("حدث خطأ في حذف التقديمات. الرجاء المحاولة مرة أخرى.");
      }
    }
  };

  const renderFormDataTable = (formData, fieldsToUse = null) => {
    if (!formData) return <p className="text-gray-500">لا توجد بيانات</p>;

    // Use provided fields or default to formFields
    const fields = fieldsToUse || formFields;

    // Use form fields from the loaded configuration to determine order
    // Create field order from formFields, prioritizing configured fields
    const fieldOrder = fields.map((field) => field.label);

    // Filter out "_other" fields and image data, then sort entries: ordered fields first, then others
    const filteredEntries = Object.entries(formData).filter(([key, value]) => {
      // Filter out "_other" fields
      if (key.includes("_other")) return false;

      // Filter out base64 image data
      if (typeof value === "string" && value.startsWith("data:image/")) {
        return false;
      }

      // Check if this is a textarea field - don't filter it out even if long
      const fieldConfig = fields.find((field) => field.label === key);
      const isTextarea = fieldConfig && fieldConfig.type === "textarea";

      // Filter out very long strings that might be image data (but keep textarea fields)
      if (
        !isTextarea &&
        typeof value === "string" &&
        value.length > 200 &&
        !value.includes("\n") // Textarea usually has newlines
      ) {
        return false;
      }

      return true;
    });

    const sortedEntries = filteredEntries.sort(([keyA], [keyB]) => {
      const indexA = fieldOrder.indexOf(keyA);
      const indexB = fieldOrder.indexOf(keyB);

      // If both are in the order list, sort by their position
      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB;
      }
      // If only A is in the order list, A comes first
      if (indexA !== -1) return -1;
      // If only B is in the order list, B comes first
      if (indexB !== -1) return 1;
      // If neither is in the order list, sort alphabetically
      return keyA.localeCompare(keyB, "ar");
    });

    // Helper function to format values properly
    const formatValue = (key, value) => {
      if (value === null || value === undefined) return "غير محدد";

      // Find the field configuration from formFields
      const fieldConfig = fields.find((field) => field.label === key);

      // Special handling for checkbox fields with "other" options
      if (
        fieldConfig &&
        fieldConfig.type === "checkbox" &&
        fieldConfig.hasOtherOption
      ) {
        if (Array.isArray(value)) {
          const items = [...value];
          const otherText = formData[`${key}_other_text`];
          if (otherText && formData[`${key}_other`]) {
            items.push(`أخرى: ${otherText}`);
          }
          return items.length > 0 ? items.join(", ") : "غير محدد";
        }
        return "غير محدد";
      }

      // Special handling for services and hotels with "other" options (backward compatibility)
      if (key === "إختر الخدمات المطلوبة" || key === "إختر الفنادق المطلوبة") {
        if (Array.isArray(value)) {
          const items = [...value];
          const otherText = formData[`${key}_other_text`];
          if (otherText && formData[`${key}_other`]) {
            items.push(`أخرى: ${otherText}`);
          }
          return items.length > 0 ? items.join(", ") : "غير محدد";
        }
        return "غير محدد";
      }

      // Special handling for textarea fields - preserve formatting
      if (fieldConfig && fieldConfig.type === "textarea") {
        if (typeof value === "string" && value.trim() === "") {
          return "غير محدد";
        }
        return String(value); // Return as-is to preserve newlines
      }

      if (Array.isArray(value)) {
        return value.length > 0 ? value.join(", ") : "غير محدد";
      }
      if (typeof value === "object") {
        return JSON.stringify(value, null, 2);
      }
      if (typeof value === "string" && value.trim() === "") {
        return "غير محدد";
      }
      return String(value);
    };

    return (
      <div className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden shadow-md">
        <table className="min-w-full">
          <thead>
            <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
              <th className="py-4 px-6 text-right border-b-2 border-gray-300 font-bold text-gray-800 text-lg">
                الحقل
              </th>
              <th className="py-4 px-6 text-right border-b-2 border-gray-300 font-bold text-gray-800 text-lg">
                القيمة
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedEntries.map(([key, value], index) => {
              const fieldConfig = fields.find((field) => field.label === key);
              const isTextarea = fieldConfig && fieldConfig.type === "textarea";

              return (
                <tr
                  key={key}
                  className={`border-b border-gray-200 transition-colors ${
                    index % 2 === 0 ? "bg-white" : "bg-gray-50"
                  } hover:bg-blue-50`}
                >
                  <td className="py-4 px-6 font-bold text-[hsl(173,100%,25%)] text-right text-base">
                    {key}
                  </td>
                  <td className="py-4 px-6 text-right break-words max-w-md text-gray-700">
                    <div className={isTextarea ? "whitespace-pre-wrap" : ""}>
                      {formatValue(key, value)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  // Filter submissions by category
  const getFilteredSubmissions = () => {
    const filtered = submissions.filter((submission) => {
      const category = submission.hajjCategory || "hajj_domestic"; // Default to domestic if no category
      const matches = category === selectedCategory;

      return matches;
    });

    return filtered;
  };

  // Get visible table columns from form fields (excluding images and textarea)
  const getVisibleTableColumns = () => {
    const excludedFields = ["عدد البالغين", "عدد الاطفال", "عدد الرضع"];

    return formFields.filter(
      (field) =>
        field.type !== "image" &&
        field.type !== "textarea" &&
        field.label && // Make sure label exists
        !excludedFields.includes(field.label) // Exclude person count fields (will be merged)
    );
  };

  // Calculate analytics
  const calculateAnalytics = () => {
    const filteredSubmissions = getFilteredSubmissions();
    const totalSubmissions = filteredSubmissions.length;

    const statusCounts = statusOptions.reduce((acc, status) => {
      acc[status.value] = filteredSubmissions.filter(
        (s) => s.status === status.value
      ).length;
      return acc;
    }, {});

    // Category-specific counts (using current submissions state)
    const categoryCounts = {
      hajj_domestic: submissions.filter(
        (s) => (s.hajjCategory || "hajj_domestic") === "hajj_domestic"
      ).length,
      hajj_international: submissions.filter(
        (s) => (s.hajjCategory || "hajj_domestic") === "hajj_international"
      ).length,
    };

    // Approved/Declined counts for current category
    const approvedCount = filteredSubmissions.filter(
      (s) => s.status === "confirmed" || s.status === "completed"
    ).length;
    const declinedCount = filteredSubmissions.filter(
      (s) => s.status === "cancelled"
    ).length;

    // Total counts across all categories (for overall analytics)
    const totalApproved = submissions.filter(
      (s) => s.status === "confirmed" || s.status === "completed"
    ).length;
    const totalDeclined = submissions.filter(
      (s) => s.status === "cancelled"
    ).length;
    const totalPending = submissions.filter(
      (s) => s.status === "pending"
    ).length;

    return {
      totalSubmissions,
      statusCounts,
      categoryCounts,
      approvedCount,
      declinedCount,
      // Overall analytics
      totalApproved,
      totalDeclined,
      totalPending,
      totalAll: submissions.length,
    };
  };

  const analytics = calculateAnalytics();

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
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
            تقديمات نموذج الحج
          </h1>
          <div className="flex items-center gap-4">
            <label className="text-lg font-semibold text-gray-700">
              اختر الفئة:
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="border border-gray-300 rounded-lg px-4 py-2 text-lg font-medium focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            >
              <option value="hajj_domestic">حج الداخل</option>
              <option value="hajj_international">حج الخارج</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedSubmissions.length > 0 && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-red-800 font-medium">
                  تم اختيار {selectedSubmissions.length} تقديم
                </span>
                <button
                  onClick={handleBulkDelete}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  حذف المحدد ({selectedSubmissions.length})
                </button>
              </div>
              <button
                onClick={() => {
                  setSelectedSubmissions([]);
                }}
                className="text-red-600 hover:text-red-800"
              >
                إلغاء الاختيار
              </button>
            </div>
          </div>
        )}

        {/* Category Indicator */}
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-blue-800 font-medium">
            <strong>الفئة المحددة:</strong>{" "}
            {selectedCategory === "hajj_domestic" ? "حج الداخل" : "حج الخارج"}
          </p>
          <p className="text-blue-600 text-sm mt-1">
            عرض {analytics.totalSubmissions} تقديم من الفئة المحددة
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">التقديمات المحددة</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {analytics.totalSubmissions}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">حج الداخل</h3>
            <p className="text-2xl font-bold text-green-600">
              {analytics.categoryCounts.hajj_domestic}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">حج الخارج</h3>
            <p className="text-2xl font-bold text-blue-600">
              {analytics.categoryCounts.hajj_international}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">موافق عليها</h3>
            <p className="text-2xl font-bold text-green-600">
              {analytics.approvedCount}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">مرفوضة</h3>
            <p className="text-2xl font-bold text-red-600">
              {analytics.declinedCount}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm">
                  <th className="py-3 px-4 text-right">
                    <input
                      type="checkbox"
                      checked={
                        selectedSubmissions.length ===
                          getFilteredSubmissions().length &&
                        getFilteredSubmissions().length > 0
                      }
                      onChange={handleSelectAll}
                      className="w-4 h-4 accent-[hsl(173,100%,25%)]"
                    />
                  </th>
                  <th className="py-3 px-4 text-right">رقم الطلب</th>
                  <th className="py-3 px-4 text-right">التاريخ</th>
                  {/* Person counts merged column */}
                  {formFields.some(
                    (field) =>
                      field.label === "عدد البالغين" ||
                      field.label === "عدد الاطفال" ||
                      field.label === "عدد الرضع"
                  ) && <th className="py-3 px-4 text-right">عدد الأشخاص</th>}
                  {/* Dynamic columns from form fields */}
                  {getVisibleTableColumns().map((field) => (
                    <th key={field.label} className="py-3 px-4 text-right">
                      {field.label}
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right">فئة الحج</th>
                  <th className="py-3 px-4 text-right">حالة الطلب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {getFilteredSubmissions().map((submission) => (
                  <tr
                    key={submission.id}
                    className={`hover:bg-gray-50 ${
                      selectedSubmissions.includes(submission.id)
                        ? "bg-blue-50"
                        : ""
                    }`}
                  >
                    <td className="py-3 px-4 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedSubmissions.includes(submission.id)}
                        onChange={() => handleSelectSubmission(submission.id)}
                        className="w-4 h-4 accent-[hsl(173,100%,25%)]"
                      />
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {submission.orderId || "غير محدد"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {(() => {
                        const dt = submission.createdAt || submission.updatedAt;
                        const { date, time } = formatGregorianDateTime(dt);
                        return (
                          <div className="flex flex-col leading-tight">
                            <span className="font-medium text-gray-800">
                              {date}
                            </span>
                            <span className="text-xs text-gray-500" dir="ltr">
                              {time}
                            </span>
                          </div>
                        );
                      })()}
                    </td>
                    {/* Person counts merged cell */}
                    {formFields.some(
                      (field) =>
                        field.label === "عدد البالغين" ||
                        field.label === "عدد الاطفال" ||
                        field.label === "عدد الرضع"
                    ) && (
                      <td className="py-3 px-4 text-sm">
                        <div className="flex flex-col gap-1">
                          {submission.hajjFormData?.["عدد البالغين"] !==
                            undefined && (
                            <span className="text-blue-600 font-semibold">
                              بالغين:{" "}
                              {submission.hajjFormData["عدد البالغين"] || "0"}
                            </span>
                          )}
                          {submission.hajjFormData?.["عدد الاطفال"] !==
                            undefined && (
                            <span className="text-green-600 font-semibold">
                              أطفال:{" "}
                              {submission.hajjFormData["عدد الاطفال"] || "0"}
                            </span>
                          )}
                          {submission.hajjFormData?.["عدد الرضع"] !==
                            undefined && (
                            <span className="text-purple-600 font-semibold">
                              رضع: {submission.hajjFormData["عدد الرضع"] || "0"}
                            </span>
                          )}
                        </div>
                      </td>
                    )}
                    {/* Dynamic cells from form fields */}
                    {getVisibleTableColumns().map((field) => {
                      const value =
                        submission.hajjFormData?.[field.label] || "";
                      let displayValue = "غير محدد";

                      // Handle checkbox fields with "other" option
                      if (
                        field.type === "checkbox" &&
                        field.hasOtherOption &&
                        Array.isArray(value)
                      ) {
                        const items = [...value];
                        const otherText =
                          submission.hajjFormData?.[
                            `${field.label}_other_text`
                          ];
                        const hasOther =
                          submission.hajjFormData?.[`${field.label}_other`];
                        if (otherText && hasOther) {
                          // Check if "أخرى" already exists in the array
                          const otherIndex = items.indexOf("أخرى");
                          if (otherIndex !== -1) {
                            // Replace "أخرى" with "أخرى: {otherText}"
                            items[otherIndex] = `أخرى: ${otherText}`;
                          } else {
                            // Add "أخرى: {otherText}" if not present
                            items.push(`أخرى: ${otherText}`);
                          }
                        }
                        displayValue =
                          items.length > 0 ? items.join(", ") : "غير محدد";
                      } else if (value) {
                        if (Array.isArray(value)) {
                          displayValue = value.join(", ");
                        } else if (typeof value === "object") {
                          displayValue = JSON.stringify(value);
                        } else {
                          displayValue = String(value);
                        }
                      }

                      // Special handling for checkbox with "other" option (backward compatibility)
                      if (
                        (field.label === "إختر الخدمات المطلوبة" ||
                          field.label === "إختر الفنادق المطلوبة") &&
                        Array.isArray(value)
                      ) {
                        const items = [...value];
                        const otherText =
                          submission.hajjFormData?.[
                            `${field.label}_other_text`
                          ];
                        const hasOther =
                          submission.hajjFormData?.[`${field.label}_other`];
                        if (otherText && hasOther) {
                          items.push(`أخرى: ${otherText}`);
                        }
                        displayValue =
                          items.length > 0 ? items.join(", ") : "غير محدد";
                      }

                      // Fallback for backward compatibility
                      if (!displayValue || displayValue === "غير محدد") {
                        if (
                          field.label === "اسم الحاج" &&
                          submission.customerName
                        ) {
                          displayValue = submission.customerName;
                        } else if (
                          (field.label === "رقم الجوال" ||
                            field.label === "رقم الهاتف") &&
                          submission.customerPhone
                        ) {
                          displayValue = submission.customerPhone;
                        }
                      }

                      // Handle textarea fields - truncate in table
                      const isTextarea = field.type === "textarea";
                      const maxLength = isTextarea ? 100 : undefined;
                      const truncatedValue =
                        isTextarea && displayValue.length > maxLength
                          ? displayValue.substring(0, maxLength) + "..."
                          : displayValue;

                      return (
                        <td key={field.label} className="py-3 px-4 text-sm">
                          <div
                            className={`${
                              isTextarea ? "max-w-md" : "max-w-xs"
                            } truncate`}
                            title={displayValue}
                          >
                            {truncatedValue}
                          </div>
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-sm">
                      <span
                        className={`px-4 py-2 text-sm font-semibold rounded-full whitespace-nowrap inline-block ${
                          (submission.hajjCategory || "hajj_domestic") ===
                          "hajj_domestic"
                            ? "bg-green-100 text-green-900"
                            : "bg-blue-100 text-blue-900"
                        }`}
                      >
                        {(submission.hajjCategory || "hajj_domestic") ===
                        "hajj_domestic"
                          ? "حج الداخل"
                          : "حج الخارج"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="flex flex-col gap-2">
                        <select
                          value={submission.status || "pending"}
                          onChange={(e) =>
                            handleStatusChange(submission.id, e.target.value)
                          }
                          className={`px-3 py-1 rounded-lg text-sm font-medium border-0 ${
                            statusOptions.find(
                              (s) =>
                                s.value === (submission.status || "pending")
                            )?.color
                          }`}
                        >
                          {statusOptions.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleViewDetails(submission)}
                            className="text-blue-600 cursor-pointer hover:text-blue-800 bg-blue-50 hover:bg-blue-100 p-2 rounded text-xs transition-colors"
                            title="عرض التفاصيل"
                          >
                            <FaEye className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() =>
                              handleDeleteSubmission(submission.id)
                            }
                            className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 p-2 rounded text-xs transition-colors"
                            title="حذف هذا التقديم"
                          >
                            <FaTrash className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Details Modal */}
        {showDetailsModal && selectedSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl p-8 relative max-h-[95vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-gray-200">
                <h2 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
                  تفاصيل التقديم
                </h2>
                <button
                  className="cursor-pointer text-gray-400 hover:text-red-600 text-3xl font-bold w-10 h-10 flex items-center justify-center rounded-full hover:bg-red-50 transition-all duration-200"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="إغلاق"
                >
                  ×
                </button>
              </div>

              {/* All Data in One Unified View */}
              <div className="space-y-6">
                {/* Dynamic Summary Sections based on form fields */}
                {(() => {
                  // Use modalFormFields if available, otherwise use formFields
                  const fieldsToUse =
                    modalFormFields.length > 0 ? modalFormFields : formFields;

                  // Find checkbox fields with "other" option for special display
                  const checkboxFields = fieldsToUse.filter(
                    (field) => field.type === "checkbox" && field.hasOtherOption
                  );

                  // Check if we have person count fields
                  const hasPersonCounts =
                    selectedSubmission.hajjFormData &&
                    (selectedSubmission.hajjFormData["عدد البالغين"] ||
                      selectedSubmission.hajjFormData["عدد الاطفال"] ||
                      selectedSubmission.hajjFormData["عدد الرضع"]);

                  return (
                    <>
                      {/* Person Counts Summary - only show if fields exist */}
                      {hasPersonCounts && (
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border-2 border-blue-200 shadow-md mb-6">
                          <h4 className="font-bold text-xl text-blue-800 mb-5 flex items-center gap-2">
                            <span className="text-2xl">👥</span>
                            عدد الأشخاص
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {selectedSubmission.hajjFormData["عدد البالغين"] !==
                              undefined && (
                              <div className="bg-white rounded-xl p-5 text-center shadow-md border-2 border-blue-300 hover:shadow-lg transition-shadow">
                                <div className="text-4xl font-bold text-blue-600 mb-2">
                                  {selectedSubmission.hajjFormData[
                                    "عدد البالغين"
                                  ] || "0"}
                                </div>
                                <div className="text-base font-semibold text-blue-700">
                                  البالغين (فوق 11 سنة)
                                </div>
                              </div>
                            )}
                            {selectedSubmission.hajjFormData["عدد الاطفال"] !==
                              undefined && (
                              <div className="bg-white rounded-xl p-5 text-center shadow-md border-2 border-green-300 hover:shadow-lg transition-shadow">
                                <div className="text-4xl font-bold text-green-600 mb-2">
                                  {selectedSubmission.hajjFormData[
                                    "عدد الاطفال"
                                  ] || "0"}
                                </div>
                                <div className="text-base font-semibold text-green-700">
                                  الأطفال (من 2-11 سنة)
                                </div>
                              </div>
                            )}
                            {selectedSubmission.hajjFormData["عدد الرضع"] !==
                              undefined && (
                              <div className="bg-white rounded-xl p-5 text-center shadow-md border-2 border-purple-300 hover:shadow-lg transition-shadow">
                                <div className="text-4xl font-bold text-purple-600 mb-2">
                                  {selectedSubmission.hajjFormData[
                                    "عدد الرضع"
                                  ] || "0"}
                                </div>
                                <div className="text-base font-semibold text-purple-700">
                                  الرضع (من 0-2 سنة)
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Dynamic Checkbox Fields Summary */}
                      {checkboxFields.length > 0 && (
                        <div
                          className={`grid grid-cols-1 ${
                            checkboxFields.length === 1
                              ? "md:grid-cols-1"
                              : "md:grid-cols-2"
                          } gap-4`}
                        >
                          {checkboxFields.map((field, index) => {
                            const fieldValue =
                              selectedSubmission.hajjFormData?.[field.label] ||
                              [];
                            const otherText =
                              selectedSubmission.hajjFormData?.[
                                `${field.label}_other_text`
                              ];
                            const hasOther =
                              selectedSubmission.hajjFormData?.[
                                `${field.label}_other`
                              ];

                            const items = Array.isArray(fieldValue)
                              ? [...fieldValue]
                              : [];
                            if (otherText && hasOther) {
                              items.push(`أخرى: ${otherText}`);
                            }

                            const colors = [
                              {
                                bg: "bg-green-50",
                                border: "border-green-200",
                                text: "text-green-800",
                                borderAccent: "border-green-300",
                              },
                              {
                                bg: "bg-orange-50",
                                border: "border-orange-200",
                                text: "text-orange-800",
                                borderAccent: "border-orange-300",
                              },
                              {
                                bg: "bg-purple-50",
                                border: "border-purple-200",
                                text: "text-purple-800",
                                borderAccent: "border-purple-300",
                              },
                              {
                                bg: "bg-blue-50",
                                border: "border-blue-200",
                                text: "text-blue-800",
                                borderAccent: "border-blue-300",
                              },
                            ];
                            const color = colors[index % colors.length];

                            return (
                              <div
                                key={field.label}
                                className={`${color.bg} p-5 rounded-xl border-2 ${color.border} shadow-md hover:shadow-lg transition-shadow`}
                              >
                                <h4
                                  className={`font-bold text-lg ${color.text} mb-4 flex items-center gap-2`}
                                >
                                  <span className="text-xl">✓</span>
                                  {field.label}
                                </h4>
                                <div className="space-y-2">
                                  {items.length > 0 ? (
                                    items.map((item, itemIndex) => (
                                      <div
                                        key={itemIndex}
                                        className={`text-base bg-white px-4 py-3 rounded-lg border-r-4 ${color.borderAccent} shadow-sm hover:shadow-md transition-shadow font-medium`}
                                      >
                                        {item}
                                      </div>
                                    ))
                                  ) : (
                                    <span className="text-gray-500 italic">
                                      لا توجد خيارات محددة
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Form Data Table */}
                {selectedSubmission.hajjFormData &&
                Object.keys(selectedSubmission.hajjFormData).length > 0 ? (
                  <div>
                    <h4 className="font-bold text-xl text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-2xl">📝</span>
                      تفاصيل النموذج
                    </h4>
                    {renderFormDataTable(
                      selectedSubmission.hajjFormData,
                      modalFormFields.length > 0 ? modalFormFields : formFields
                    )}
                  </div>
                ) : (
                  <div className="bg-gray-50 p-6 rounded-xl border-2 border-gray-200">
                    <p className="text-gray-500 text-center text-lg font-medium">
                      لا توجد بيانات نموذج متاحة
                    </p>
                  </div>
                )}

                {/* Images Section - Only show if there are actual images */}
                {(() => {
                  const imageFields = Object.entries(
                    selectedSubmission.hajjFormData || {}
                  ).filter(
                    ([_key, value]) =>
                      typeof value === "string" &&
                      value.startsWith("data:image/")
                  );

                  return imageFields.length > 0 ? (
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-xl border-2 border-gray-200 shadow-md">
                      <h4 className="font-bold text-xl text-gray-800 mb-5 flex items-center gap-2">
                        <span className="text-2xl">🖼️</span>
                        الصور المرفقة
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {imageFields.map(([key, imageData]) => (
                          <div
                            key={key}
                            className="bg-white p-4 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition-all duration-300"
                          >
                            <img
                              src={imageData}
                              alt={key}
                              className="w-full h-64 object-cover rounded-lg border-2 border-gray-300 cursor-pointer hover:opacity-90 hover:scale-105 transition-all duration-300 mb-3"
                              onClick={() => window.open(imageData, "_blank")}
                              title="انقر لعرض الصورة بالحجم الكامل"
                            />
                            <p className="text-base font-semibold text-gray-700 text-center bg-gray-50 py-2 px-3 rounded-lg">
                              {key}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>

              {/* Custom Form Data */}
              {selectedSubmission.customFormData &&
                Object.keys(selectedSubmission.customFormData).length > 0 && (
                  <div className="mt-6 pt-6 border-t-2 border-gray-200">
                    <h3 className="text-xl font-bold mb-5 text-[hsl(173,100%,25%)] flex items-center gap-2">
                      <span className="text-2xl">📋</span>
                      البيانات الإضافية
                    </h3>
                    <div className="max-h-96 overflow-y-auto">
                      {renderFormDataTable(selectedSubmission.customFormData)}
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminAlhajFormSubmissions;
