import React, { useEffect, useState, useCallback } from "react";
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
import { calculateCreationOrder, generateOrderId } from "../utils/orderUtils";
import { getFormFields } from "../services/formFieldsApi";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";
import { hasAdminAccess, hasPermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";

const ORDER_DATE_HEADER = "التاريخ";

const AdminUmrahFormSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [allSubmissions, setAllSubmissions] = useState([]); // Store all submissions
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("domestic"); // Filter by category
  const [formFieldsConfig, setFormFieldsConfig] = useState([]); // Store form fields configuration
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

  // Filter submissions by category
  const filterSubmissionsByCategory = useCallback(
    (submissionsList, category) => {
      const filtered = submissionsList.filter(
        (submission) => submission.tripCategory === category
      );
      setSubmissions(filtered);
    },
    []
  );

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const submissionsQuery = query(
        collection(db, "umrahFormSubmissions"),
        orderBy("createdAt", "desc")
      );

      const submissionsSnapshot = await getDocs(submissionsQuery);

      const submissionsData = submissionsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().status || "pending", // Default status
      }));

      // Fetch all products to match with submissions
      const productsQuery = query(collection(db, "products"));
      const productsSnapshot = await getDocs(productsQuery);
      const productsData = productsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Create a map of productId to product name for quick lookup
      const productMap = new Map();
      productsData.forEach((product) => {
        if (product.id && product.name) {
          productMap.set(product.id, product.name);
        }
      });

      if (submissionsData.length === 0) {
        setError("لا توجد تقديمات في الوقت الحالي");
        setAllSubmissions([]);
      } else {
        setError(""); // Clear any previous errors

        // Calculate creation order for each submission to generate consistent order numbers
        // Use the same logic as UserOrders.jsx - look at the bookings collection for Umrah products
        const submissionsWithCreationOrder = await Promise.all(
          submissionsData.map(async (submission) => {
            // Fetch product name from products collection
            let productName = submission.productName || "غير محدد";
            if (submission.productId) {
              const matchedProduct = productMap.get(submission.productId);
              if (matchedProduct) {
                productName = matchedProduct;
              }
            }

            // For Umrah form submissions, we need to match the order numbers from UserOrders.jsx
            // Use the EXACT same query as UserOrders.jsx to ensure consistency
            const allUmrahBookingsQuery = query(
              collection(db, "bookings"),
              where("productType", "==", "trip"),
              where("isUmrahProduct", "==", true),
              where("paymentStatus", "in", [
                "paid",
                "completed",
                "cancelled",
                "pending_review",
              ])
            );
            const allUmrahBookingsSnapshot = await getDocs(
              allUmrahBookingsQuery
            );
            const allUmrahBookings = allUmrahBookingsSnapshot.docs.map(
              (doc) => ({
                id: doc.id,
                ...doc.data(),
              })
            );

            // Find the corresponding booking for this submission
            // We'll match by userId and creation time proximity
            const submissionUserId = submission.userId;
            const submissionCreatedAt = new Date(submission.createdAt);

            // Find the booking that matches this submission
            const matchingBooking = allUmrahBookings.find((booking) => {
              if (booking.userId !== submissionUserId) return false;

              // Check if the booking was created around the same time as the submission
              const bookingCreatedAt = new Date(booking.createdAt);
              const timeDiff = Math.abs(
                bookingCreatedAt.getTime() - submissionCreatedAt.getTime()
              );

              // Allow up to 1 hour difference (in case there's a delay between form submission and booking creation)
              return timeDiff <= 60 * 60 * 1000; // 1 hour in milliseconds
            });

            if (matchingBooking) {
              // Use the booking's creation order for consistent numbering
              // This ensures the same order number as UserOrders.jsx
              const creationOrder = calculateCreationOrder(
                matchingBooking.id,
                allUmrahBookings
              );

              // Generate order ID
              const orderId = generateOrderId(
                {
                  productType: "trip",
                  isUmrahProduct: true,
                  ...matchingBooking,
                },
                creationOrder
              );

              return {
                ...submission,
                productNameFromProducts: productName,
                creationOrder,
                matchingBookingId: matchingBooking.id,
                orderId,
                // Use the booking's data for order number generation
                orderData: matchingBooking,
              };
            } else {
              // If no matching booking found, fall back to submission-based ordering
              // But this should be rare since most submissions should have corresponding bookings
              const creationOrder = calculateCreationOrder(
                submission.id,
                submissionsData
              );

              // Generate order ID from submission
              const orderId = generateOrderId(
                {
                  productType: "trip",
                  isUmrahProduct: true,
                  ...submission,
                },
                creationOrder
              );

              return {
                ...submission,
                productNameFromProducts: productName,
                creationOrder,
                matchingBookingId: null,
                orderId,
                orderData: submission,
              };
            }
          })
        );

        setAllSubmissions(submissionsWithCreationOrder);
        // Apply category filter
        filterSubmissionsByCategory(
          submissionsWithCreationOrder,
          selectedCategory
        );
      }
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
  }, [selectedCategory, filterSubmissionsByCategory]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      // Check if user has admin access
      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
        return;
      }

      // Check if user has permission to view Umrah orders
      // For Umrah orders, we check "orders.orders" permission
      const hasOrderPermission = await hasPermission(user, "orders.orders");
      if (!hasOrderPermission) {
        // If no specific permission, check fullAccess
        const hasFullAccess = await hasPermission(user, "fullAccess");
        if (!hasFullAccess) {
          navigate("/admin/dashboard");
          return;
        }
      }

      // User has permission, fetch submissions
      fetchSubmissions();
    });

    return () => unsubscribe();
  }, [navigate, fetchSubmissions]);

  // Load form fields configuration for the selected category
  const loadFormFieldsConfig = useCallback(async (category) => {
    try {
      const formKey = `trip-${category}`;
      const fields = await getFormFields(formKey);

      setFormFieldsConfig(fields || []);
    } catch (error) {

      setFormFieldsConfig([]);
    }
  }, []);

  // Load form fields when category changes
  useEffect(() => {
    loadFormFieldsConfig(selectedCategory);
  }, [selectedCategory, loadFormFieldsConfig]);

  // Handle category filter change
  useEffect(() => {
    if (allSubmissions.length > 0) {
      filterSubmissionsByCategory(allSubmissions, selectedCategory);
    }
  }, [selectedCategory, allSubmissions, filterSubmissionsByCategory]);

  const handleDeleteSubmission = async (submissionId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا التقديم؟")) {
      try {
        const submissionRef = doc(db, "umrahFormSubmissions", submissionId);
        await deleteDoc(submissionRef);

        setSubmissions((prevSubmissions) =>
          prevSubmissions.filter((submission) => submission.id !== submissionId)
        );

        alert("تم حذف التقديم بنجاح");
      } catch (err) {

        setError("حدث خطأ في حذف التقديم");
      }
    }
  };

  const handleStatusChange = async (submissionId, newStatus) => {
    try {
      const submissionRef = doc(db, "umrahFormSubmissions", submissionId);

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
            where("isUmrahProduct", "==", true)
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

  const handleViewDetails = (submission) => {
    setSelectedSubmission(submission);
    setShowDetailsModal(true);
  };

  // Get table headers based on selected category and form fields configuration
  const getTableHeaders = () => {
    // For specific categories, use the form fields configuration
    if (formFieldsConfig.length > 0) {
      // Get field labels from form configuration
      const headers = formFieldsConfig.map((field) => field.label);

      // Add "عنوان الرحلة" column for domestic and international categories
      if (selectedCategory === "domestic" || selectedCategory === "international") {
        // Insert "رقم الطلب" and "عنوان الرحلة" at the beginning
        return ["رقم الطلب", "عنوان الرحلة", ...headers, ORDER_DATE_HEADER, "حالة الطلب"];
      }

      // Add status column at the end
      return ["رقم الطلب", ...headers, ORDER_DATE_HEADER, "حالة الطلب"];
    }

    // Fallback to default headers if form fields not loaded yet
    // Add "عنوان الرحلة" for domestic and international
    if (selectedCategory === "domestic" || selectedCategory === "international") {
      return [
        "رقم الطلب",
        "عنوان الرحلة",
        "اسم المعتمر",
        "رقم الجوال",
        ORDER_DATE_HEADER,
        "حالة الطلب",
      ];
    }
    return ["رقم الطلب", "اسم المعتمر", "رقم الجوال", ORDER_DATE_HEADER, "حالة الطلب"];
  };

  // Render table cell content based on category and field
  const renderTableCell = (submission, header) => {
    const formData = submission.tripFormData || {};

    // Handle "رقم الطلب" column
    if (header === "رقم الطلب") {
      const orderId = submission.orderId || "غير محدد";
      return (
        <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
          {orderId}
        </span>
      );
    }

    // Handle "عنوان الرحلة" column (product name)
    if (header === "عنوان الرحلة") {
      const productName = submission.productNameFromProducts || submission.productName || "غير محدد";
      return (
        <span className="text-sm font-medium text-[hsl(173,100%,25%)]">
          {productName}
        </span>
      );
    }

    // Handle order date/time (Gregorian)
    if (header === ORDER_DATE_HEADER) {
      const dt =
        submission?.orderData?.createdAt ||
        submission?.createdAt ||
        submission?.orderData?.updatedAt ||
        submission?.updatedAt;
      const { date, time } = formatGregorianDateTime(dt);
      return (
        <div className="flex flex-col leading-tight">
          <span className="font-medium text-gray-800">{date}</span>
          <span className="text-xs text-gray-500" dir="ltr">
            {time}
          </span>
        </div>
      );
    }

    // Handle status column
    if (header === "حالة الطلب") {
      return (
        <div className="flex flex-col gap-2">
          <select
            value={submission.status || "pending"}
            onChange={(e) => handleStatusChange(submission.id, e.target.value)}
            className={`px-3 py-1 rounded-lg text-sm font-medium border-0 ${
              statusOptions.find(
                (s) => s.value === (submission.status || "pending")
              )?.color
            }`}
          >
            {statusOptions.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              onClick={() => handleViewDetails(submission)}
              className="text-blue-600 cursor-pointer hover:text-blue-800 bg-blue-50 hover:bg-blue-100 p-2 rounded text-xs transition-colors"
              title="عرض التفاصيل"
            >
              <FaEye className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDeleteSubmission(submission.id)}
              className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 p-2 rounded text-xs transition-colors"
              title="حذف هذا التقديم"
            >
              <FaTrash className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }

    // Find the field configuration for this header
    const fieldConfig = formFieldsConfig.find(
      (field) => field.label === header
    );

    // Get the value from form data
    let value = formData[header];

    // Handle different field types
    if (fieldConfig) {
      switch (fieldConfig.type) {
        case "image": {
          // Check if image exists in tripImages or formData
          const hasImage = submission.tripImages?.[header] || formData[header];
          return hasImage ? (
            <span className="text-sm text-green-600 font-medium">
              ✓ صورة موجودة
            </span>
          ) : (
            <span className="text-gray-500">غير موجود</span>
          );
        }

        case "tel": {
          // Handle phone number with country code
          const phoneNumber = formData[header];
          const countryCode = formData[`${header}_countryCode`];
          const customCountryCode = formData[`${header}_customCountryCode`];
          if (!phoneNumber) return "غير محدد";
          const displayCountryCode =
            countryCode === "other" ? customCountryCode : countryCode;
          const fullPhoneNumber = displayCountryCode
            ? `${displayCountryCode}${phoneNumber}`
            : phoneNumber;
          return (
            <span className="font-mono text-sm" dir="ltr">
              {fullPhoneNumber}
            </span>
          );
        }

        case "checkbox": {
          // Handle checkbox arrays
          // First check if "أخرى" option is selected (for checkbox fields with hasOtherOption)
          const otherCheckbox = formData[`${header}_other`];
          const otherCheckboxText = formData[`${header}_other_text`];

          if (otherCheckbox && otherCheckboxText && otherCheckboxText.trim()) {
            // If "أخرى" checkbox is selected and has custom text
            const selectedItems = Array.isArray(value) ? value : [];
            return (
              <div className="space-y-1">
                {selectedItems.map((item, index) => (
                  <div
                    key={index}
                    className="text-sm bg-blue-50 px-2 py-1 rounded border-r-2 border-blue-300"
                  >
                    {item}
                  </div>
                ))}
                <div className="text-sm bg-blue-50 px-2 py-1 rounded border-r-2 border-blue-300">
                  <span className="text-gray-600">أخرى:</span>{" "}
                  <span className="font-semibold text-[hsl(173,100%,25%)]">
                    {otherCheckboxText}
                  </span>
                </div>
              </div>
            );
          }

          if (Array.isArray(value)) {
            if (value.length === 0) {
              // Check if "أخرى" was selected but no other items
              if (
                otherCheckbox &&
                otherCheckboxText &&
                otherCheckboxText.trim()
              ) {
                return (
                  <div>
                    <div className="text-sm text-gray-600 mb-1">أخرى</div>
                    <div className="font-semibold text-[hsl(173,100%,25%)]">
                      {otherCheckboxText}
                    </div>
                  </div>
                );
              }
              return <span className="text-gray-500">غير محدد</span>;
            }
            return (
              <div className="space-y-1">
                {value.map((item, index) => (
                  <div
                    key={index}
                    className="text-sm bg-blue-50 px-2 py-1 rounded border-r-2 border-blue-300"
                  >
                    {item}
                  </div>
                ))}
                {/* Show "أخرى" custom text if it exists */}
                {otherCheckbox &&
                  otherCheckboxText &&
                  otherCheckboxText.trim() && (
                    <div className="text-sm bg-blue-50 px-2 py-1 rounded border-r-2 border-blue-300">
                      <span className="text-gray-600">أخرى:</span>{" "}
                      <span className="font-semibold text-[hsl(173,100%,25%)]">
                        {otherCheckboxText}
                      </span>
                    </div>
                  )}
              </div>
            );
          }
          return value || <span className="text-gray-500">غير محدد</span>;
        }

        case "radio":
        case "select": {
          // First check if there's an _other_text field (even if value is empty)
          // This handles cases where "أخرى" was selected but value might not be saved correctly
          const otherText = formData[`${header}_other_text`];
          if (otherText && otherText.trim()) {
            // If _other_text exists, show it with "أخرى" label
            return (
              <div>
                <div className="text-sm text-gray-600 mb-1">أخرى</div>
                <div className="font-semibold text-[hsl(173,100%,25%)]">
                  {otherText}
                </div>
              </div>
            );
          }

          // Handle single selection
          if (!value || value === "" || value === "غير محدد") {
            return <span className="text-gray-500">غير محدد</span>;
          }

          // Check if "أخرى" (Other) is selected and has custom text
          // Normalize the value for comparison
          const normalizedValue = String(value).toLowerCase().trim();
          const isOtherSelected =
            normalizedValue.includes("أخرى") ||
            normalizedValue.includes("اخرى") ||
            normalizedValue.includes("other");

          if (isOtherSelected) {
            if (otherText && otherText.trim()) {
              return (
                <div>
                  <div className="text-sm text-gray-600 mb-1">{value}</div>
                  <div className="font-semibold text-[hsl(173,100%,25%)]">
                    {otherText}
                  </div>
                </div>
              );
            }
            // If "أخرى" is selected but no custom text, show the value
            return value;
          }

          return value;
        }

        default:
          // Handle text, email, date, textarea, etc.
          if (Array.isArray(value)) {
            return (
              value.join(", ") || (
                <span className="text-gray-500">غير محدد</span>
              )
            );
          }
          return value || <span className="text-gray-500">غير محدد</span>;
      }
    }

    // Fallback: try to get value directly from formData
    if (Array.isArray(value)) {
      if (value.length === 0)
        return <span className="text-gray-500">غير محدد</span>;
      return (
        <div className="space-y-1">
          {value.map((item, index) => (
            <div
              key={index}
              className="text-xs bg-blue-50 px-2 py-1 rounded border-r-2 border-blue-300"
            >
              {item}
            </div>
          ))}
        </div>
      );
    }

    // Check if value is "أخرى" and has custom text
    if (typeof value === "string") {
      const isOtherSelected =
        value.toLowerCase().includes("أخرى") ||
        value.toLowerCase().includes("اخرى") ||
        value.toLowerCase().includes("other");

      if (isOtherSelected) {
        const otherText = formData[`${header}_other_text`];
        if (otherText && otherText.trim()) {
          return (
            <div>
              <div className="text-sm text-gray-600 mb-1">{value}</div>
              <div className="font-semibold text-[hsl(173,100%,25%)]">
                {otherText}
              </div>
            </div>
          );
        }
      }

      // Check if it's an image field by checking if value is a URL or base64
      if (value.startsWith("http") || value.startsWith("data:")) {
        return (
          <span className="text-sm text-green-600 font-medium">
            ✓ صورة موجودة
          </span>
        );
      }
    }

    return value || <span className="text-gray-500">غير محدد</span>;
  };

  const renderFormDataTable = (formData) => {
    if (!formData) return <p className="text-gray-500">لا توجد بيانات</p>;

    // Define the order of fields to display
    const fieldOrder = [
      "اسم المعتمر",
      "رقم الجوال",
      "البريد الإلكتروني",
      "تاريخ السفر المطلوب",
      "عدد البالغين",
      "عدد الاطفال",
      "عدد الرضع",
      "مدة الفترة المدنية",
      "مدة الفترة المكية",
      "مدة الفترة المكيه",
      "مدة البرنامج",
      "إختر الخدمات المطلوبة",
      "إختر الفنادق المطلوبة",
    ];

    // Filter out "_other" fields and duplicate phone fields
    // If both "رقم الجوال" and "رقم الهاتف" exist with same value, keep only "رقم الجوال"
    const filteredEntries = Object.entries(formData).filter(([key]) => {
      // Skip "_other" fields (they'll be shown with their parent field)
      if (key.includes("_other")) return false;

      // Always skip "رقم الهاتف" if "رقم الجوال" exists (they're duplicates)
      if (key === "رقم الهاتف" && formData["رقم الجوال"]) {
        return false; // Always filter out "رقم الهاتف" when "رقم الجوال" exists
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

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead>
            <tr className="bg-gradient-to-r from-[hsl(173,100%,25%)] via-[hsl(173,100%,30%)] to-[hsl(173,100%,35%)]">
              <th className="py-5 px-6 text-right font-bold text-white text-lg shadow-md">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                  <span>الحقل</span>
                </div>
              </th>
              <th className="py-5 px-6 text-right font-bold text-white text-lg shadow-md">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>القيمة</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedEntries.map(([key, value], index) => (
              <tr
                key={key}
                className={`border-b border-gray-200 transition-all duration-200 ${
                  index % 2 === 0
                    ? "bg-white hover:bg-blue-50"
                    : "bg-gray-50 hover:bg-blue-50"
                }`}
              >
                <td className="py-5 px-6 font-bold text-gray-800 min-w-[220px] text-lg border-r-2 border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-[hsl(173,100%,25%)]"></div>
                    <span>{key}</span>
                  </div>
                </td>
                <td className="py-5 px-6 max-w-[500px]">
                  {(() => {
                    // First, check if there's an _other_text field (even if value is empty)
                    // This handles cases where "أخرى" was selected but value might not be saved correctly
                    const otherText = formData[`${key}_other_text`];
                        if (otherText && otherText.trim()) {
                          // If _other_text exists, show it with "أخرى" label
                          return (
                            <div className="space-y-2">
                              <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-lg inline-block">
                                أخرى
                              </div>
                              <div className="bg-gradient-to-r from-purple-50 to-purple-100 px-4 py-2 rounded-lg border-r-4 border-purple-400 shadow-sm">
                                <span className="font-bold text-[hsl(173,100%,25%)] text-base">
                                  {otherText}
                                </span>
                              </div>
                            </div>
                          );
                        }

                    // Then check for "أخرى" (Other) option with custom text
                    // This must be checked early to catch select/radio fields with "أخرى"
                    if (
                      typeof value === "string" &&
                      value &&
                      value.trim() !== ""
                    ) {
                      // Normalize the value for comparison
                      const normalizedValue = value.toLowerCase().trim();
                      const isOtherSelected =
                        normalizedValue.includes("أخرى") ||
                        normalizedValue.includes("اخرى") ||
                        normalizedValue.includes("other");

                      if (isOtherSelected) {
                        if (otherText && otherText.trim()) {
                          return (
                            <div className="space-y-2">
                              <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-lg inline-block">
                                {value}
                              </div>
                              <div className="bg-gradient-to-r from-purple-50 to-purple-100 px-4 py-2 rounded-lg border-r-4 border-purple-400 shadow-sm">
                                <span className="font-bold text-[hsl(173,100%,25%)] text-base">
                                  {otherText}
                                </span>
                              </div>
                            </div>
                          );
                        }
                        // If "أخرى" is selected but no custom text, just show the value
                        return (
                          <span className="text-base font-medium text-gray-800 bg-gray-50 px-4 py-2 rounded-lg inline-block border border-gray-200">
                            {value}
                          </span>
                        );
                      }
                    }

                    // Handle arrays (checkboxes, radio selections)
                    if (Array.isArray(value)) {
                      // Check if "أخرى" option is selected (for checkbox fields with hasOtherOption)
                      const otherCheckbox = formData[`${key}_other`];
                      const otherCheckboxText = formData[`${key}_other_text`];

                      if (value.length === 0) {
                        // Check if "أخرى" was selected but no other items
                        if (
                          otherCheckbox &&
                          otherCheckboxText &&
                          otherCheckboxText.trim()
                        ) {
                          return (
                            <div className="space-y-2">
                              <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-lg inline-block">
                                أخرى
                              </div>
                              <div className="bg-gradient-to-r from-purple-50 to-purple-100 px-4 py-2 rounded-lg border-r-4 border-purple-400 shadow-sm">
                                <span className="font-bold text-[hsl(173,100%,25%)] text-base">
                                  {otherCheckboxText}
                                </span>
                              </div>
                            </div>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-2 text-gray-500 bg-gray-100 px-3 py-1 rounded-lg text-base">
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            غير محدد
                          </span>
                        );
                      }

                      return (
                        <div className="space-y-2">
                          {value.map((item, index) => (
                            <div
                              key={index}
                              className="text-base bg-gradient-to-r from-blue-50 to-blue-100 px-4 py-2 rounded-lg border-r-4 border-blue-400 break-words shadow-sm hover:shadow-md transition-shadow duration-200"
                            >
                              <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></div>
                                <span className="font-medium text-gray-800">{item}</span>
                              </div>
                            </div>
                          ))}
                          {/* Show "أخرى" custom text if it exists */}
                          {otherCheckbox &&
                            otherCheckboxText &&
                            otherCheckboxText.trim() && (
                              <div className="text-base bg-gradient-to-r from-purple-50 to-purple-100 px-4 py-2 rounded-lg border-r-4 border-purple-400 break-words shadow-sm hover:shadow-md transition-shadow duration-200">
                                <div className="flex items-center gap-2">
                                  <div className="w-1.5 h-1.5 rounded-full bg-purple-500 flex-shrink-0"></div>
                                  <span className="text-gray-600 font-medium">أخرى:</span>{" "}
                                  <span className="font-bold text-[hsl(173,100%,25%)]">
                                    {otherCheckboxText}
                                  </span>
                                </div>
                              </div>
                            )}
                        </div>
                      );
                    }

                    // For non-array values, also check if it's a checkbox field with "أخرى" selected
                    // This handles cases where the value might not be an array
                    const otherCheckbox = formData[`${key}_other`];
                    const otherCheckboxText = formData[`${key}_other_text`];
                    if (
                      otherCheckbox &&
                      otherCheckboxText &&
                      otherCheckboxText.trim()
                    ) {
                      return (
                        <div>
                          <div className="text-base text-gray-600 mb-1">
                            أخرى
                          </div>
                          <div className="font-semibold text-[hsl(173,100%,25%)]">
                            {otherCheckboxText}
                          </div>
                        </div>
                      );
                    }

                    // Handle image URLs (including base64) - Skip display in table
                    if (
                      typeof value === "string" &&
                      (value.startsWith("http") ||
                        value.startsWith("data:") ||
                        key.includes("صورة") ||
                        key.includes("image"))
                    ) {
                      return (
                        <div className="inline-flex items-center gap-2 bg-green-50 px-4 py-2 rounded-lg border border-green-200">
                          <svg
                            className="w-5 h-5 text-green-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          <span className="text-base text-green-700 font-semibold">
                            صورة موجودة في قسم الصور المرفقة
                          </span>
                        </div>
                      );
                    }

                    // Handle objects
                    if (typeof value === "object" && value !== null) {
                      return (
                        <pre className="text-xs bg-gray-100 p-2 rounded text-left">
                          {JSON.stringify(value, null, 2)}
                        </pre>
                      );
                    }

                    // Handle phone numbers with country codes
                    if (key.includes("جوال") || key.includes("هاتف")) {
                      const countryCodeKey = `${key}_countryCode`;
                      const customCountryCodeKey = `${key}_customCountryCode`;
                      const countryCode = formData[countryCodeKey];
                      const customCountryCode = formData[customCountryCodeKey];

                      // Determine which country code to display
                      const displayCountryCode =
                        countryCode === "other"
                          ? customCountryCode
                          : countryCode;

                      if (displayCountryCode) {
                        // Combine country code and phone number
                        const fullPhoneNumber = `${displayCountryCode}${value}`;
                        return (
                          <div className="inline-flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-lg border border-blue-200">
                            <svg
                              className="w-5 h-5 text-blue-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                              />
                            </svg>
                            <span className="font-mono text-base font-semibold text-blue-800" dir="ltr">
                              {fullPhoneNumber}
                            </span>
                          </div>
                        );
                      }
                      // If no country code but value exists, show it with LTR direction
                      if (value) {
                        return (
                          <div className="inline-flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-lg border border-blue-200">
                            <svg
                              className="w-5 h-5 text-blue-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                              />
                            </svg>
                            <span className="font-mono text-base font-semibold text-blue-800" dir="ltr">
                              {value}
                            </span>
                          </div>
                        );
                      }
                    }

                    // Handle "أخرى" (Other) option with custom text
                    // Check this BEFORE regular string handling to catch "أخرى" selections
                    if (typeof value === "string") {
                      const isOtherSelected =
                        value.toLowerCase().includes("أخرى") ||
                        value.toLowerCase().includes("اخرى") ||
                        value.toLowerCase().includes("other");

                      if (isOtherSelected) {
                        // Check for _other_text field
                        const otherText = formData[`${key}_other_text`];
                        if (otherText && otherText.trim()) {
                          return (
                            <div>
                              <div className="text-sm text-gray-600 mb-1">
                                {value}
                              </div>
                              <div className="font-semibold text-[hsl(173,100%,25%)]">
                                {otherText}
                              </div>
                            </div>
                          );
                        }
                        // If "أخرى" is selected but no custom text, just show the value
                        return value;
                      }
                    }

                    // Handle regular values
                    if (!value || value === "" || value === "غير محدد") {
                      return (
                        <span className="inline-flex items-center gap-2 text-gray-500 bg-gray-100 px-3 py-1 rounded-lg text-base">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                          غير محدد
                        </span>
                      );
                    }
                    return (
                      <span className="text-base font-medium text-gray-800 bg-gray-50 px-4 py-2 rounded-lg inline-block border border-gray-200">
                        {value}
                      </span>
                    );
                  })()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Calculate analytics
  const calculateAnalytics = () => {
    const totalSubmissions = submissions.length;
    const todaySubmissions = submissions.filter((s) => {
      const today = new Date().toDateString();
      const submissionDate = new Date(s.createdAt).toDateString();
      return today === submissionDate;
    }).length;

    const statusCounts = statusOptions.reduce((acc, status) => {
      acc[status.value] = submissions.filter(
        (s) => s.status === status.value
      ).length;
      return acc;
    }, {});

    const deletedCount = submissions.filter(
      (s) => s.status === "cancelled"
    ).length;

    return {
      totalSubmissions,
      todaySubmissions,
      statusCounts,
      deletedCount,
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
            تقديمات نموذج العمرة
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
              <option value="domestic">عمرة الداخل</option>
              <option value="international">عمرة الخارج</option>
              <option value="flexible">عمرة مرنة</option>
            </select>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي التقديمات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {analytics.totalSubmissions}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">اليوم</h3>
            <p className="text-2xl font-bold text-green-600">
              {analytics.todaySubmissions}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {analytics.statusCounts.pending}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">مكتمل</h3>
            <p className="text-2xl font-bold text-green-600">
              {analytics.statusCounts.completed}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المحذوفة</h3>
            <p className="text-2xl font-bold text-red-600">
              {analytics.deletedCount}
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
                  {getTableHeaders().map((header) => (
                    <th key={header} className="py-3 px-4 text-right">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {submissions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={getTableHeaders().length}
                      className="py-8 px-4 text-center text-gray-500"
                    >
                      لا توجد تقديمات للفئة المحددة
                    </td>
                  </tr>
                ) : (
                  submissions.map((submission) => (
                    <tr key={submission.id} className="hover:bg-gray-50">
                      {getTableHeaders().map((header) => (
                        <td key={header} className="py-3 px-4 text-sm">
                          {renderTableCell(submission, header)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Details Modal */}
        {showDetailsModal && selectedSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden border-2 border-gray-100">
              {/* Header - Enhanced */}
              <div className="flex items-center justify-between p-6 bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,35%)] text-white rounded-t-2xl">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">تفاصيل التقديم</h2>
                    <p className="text-sm text-white/80 mt-1">
                      بيانات النموذج المقدمة
                    </p>
                  </div>
                </div>
                <button
                  className="cursor-pointer text-white hover:text-red-200 text-3xl font-bold w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/20 transition-all duration-200 hover:rotate-90"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="إغلاق"
                >
                  ×
                </button>
              </div>

              {/* Content - Scrollable */}
              <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-br from-gray-50 to-white">
                {/* Form Data - Enhanced */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="bg-[hsl(173,100%,25%)] p-2 rounded-lg">
                      <svg
                        className="w-5 h-5 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800">
                      بيانات النموذج المقدمة
                    </h3>
                  </div>
                  <div className="bg-white border-2 border-gray-200 rounded-xl shadow-lg overflow-hidden">
                    {renderFormDataTable(selectedSubmission.tripFormData)}
                  </div>
                </div>

                {/* Custom Fields Data - Enhanced */}
                {selectedSubmission.customFieldsData &&
                  Object.keys(selectedSubmission.customFieldsData).length >
                    0 && (
                    <div className="mb-8">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="bg-purple-500 p-2 rounded-lg">
                          <svg
                            className="w-5 h-5 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                            />
                          </svg>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800">
                          معلومات إضافية
                        </h3>
                      </div>
                      <div className="bg-white border-2 border-purple-200 rounded-xl shadow-lg overflow-hidden">
                        {renderFormDataTable(
                          selectedSubmission.customFieldsData
                        )}
                      </div>
                    </div>
                  )}

                {/* Images Section - Enhanced */}
                {selectedSubmission.tripImages &&
                  Object.keys(selectedSubmission.tripImages).length > 0 && (
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="bg-green-500 p-2 rounded-lg">
                          <svg
                            className="w-5 h-5 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800">
                          الصور المرفقة
                        </h3>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {Object.entries(selectedSubmission.tripImages).map(
                          ([key, imageUrl]) => (
                            <div
                              key={key}
                              className="group text-center bg-white rounded-xl p-3 border-2 border-gray-200 hover:border-[hsl(173,100%,25%)] hover:shadow-xl transition-all duration-300"
                            >
                              <div className="relative overflow-hidden rounded-lg mb-2">
                                <img
                                  src={imageUrl}
                                  alt={key}
                                  className="w-full h-32 object-cover rounded-lg cursor-pointer group-hover:scale-110 transition-transform duration-300"
                                  onClick={() => {
                                    // Handle base64 images differently
                                    if (imageUrl.startsWith("data:")) {
                                      // Create a temporary link to download/view the image
                                      const link = document.createElement("a");
                                      link.href = imageUrl;
                                      link.download = `${key}.png`;
                                      link.target = "_blank";
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                    } else {
                                      window.open(imageUrl, "_blank");
                                    }
                                  }}
                                  title="انقر لعرض الصورة"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 rounded-lg flex items-center justify-center">
                                  <svg
                                    className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                                    />
                                  </svg>
                                </div>
                              </div>
                              <p className="text-sm text-gray-700 font-semibold bg-gray-50 px-2 py-1 rounded-md">
                                {key}
                              </p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminUmrahFormSubmissions;
