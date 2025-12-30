import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  getDoc,
  doc,
  deleteDoc,
  updateDoc,
  setDoc,
  query,
  orderBy,
  where,
  limit,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { useLocation } from "react-router-dom";
import {
  FaPlus,
  FaSearch,
  FaFilter,
  FaDownload,
  FaTrash,
  FaChevronDown,
  FaChevronUp,
  FaFileAlt,
  FaLink,
  FaEdit,
  FaSync,
} from "react-icons/fa";

const AdminAffiliateMarketing = () => {
  const [marketers, setMarketers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // all, active, inactive
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [selectedMarketers, setSelectedMarketers] = useState(new Set());
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc");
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
      fetchMarketers();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchMarketers = async () => {
    try {
      setLoading(true);
      setError("");

      // Fetch all affiliates
      const marketersRef = collection(db, "affiliates");
      let q = query(marketersRef, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const marketersData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // OPTIMIZATION: Fetch all bookings and umrah submissions once
      const ordersRef = collection(db, "bookings");
      const umrahRef = collection(db, "umrahFormSubmissions");

      let allBookings = [];
      let allUmrahOrders = [];

      try {
        // Fetch all bookings (with limit to prevent memory issues)
        const allBookingsQuery = query(
          ordersRef,
          orderBy("createdAt", "desc"),
          limit(5000)
        );
        const allBookingsSnapshot = await getDocs(allBookingsQuery);
        allBookings = allBookingsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          orderType: "booking",
        }));
      } catch (err) {
        console.error("Error fetching bookings:", err);
        // Continue with empty array
      }

      try {
        // Fetch all umrah submissions (with limit)
        const allUmrahQuery = query(
          umrahRef,
          orderBy("createdAt", "desc"),
          limit(5000)
        );
        const allUmrahSnapshot = await getDocs(allUmrahQuery);
        allUmrahOrders = allUmrahSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            orderType: "umrahSubmission",
            // Convert 1260 to null (default price)
            totalPrice:
              data.totalPrice && data.totalPrice !== 1260
                ? data.totalPrice
                : data.price && data.price !== 1260
                ? data.price
                : null,
          };
        });
      } catch (err) {
        console.error("Error fetching umrah submissions:", err);
        // Continue with empty array
      }

      // Create maps for quick lookup
      const bookingsByAffiliateId = new Map();
      const bookingsByCouponCode = new Map();
      const bookingsByAffiliateCode = new Map();
      const umrahByAffiliateId = new Map();

      // Group bookings by affiliateId, couponCode, and affiliateCode
      allBookings.forEach((booking) => {
        if (booking.affiliateId) {
          if (!bookingsByAffiliateId.has(booking.affiliateId)) {
            bookingsByAffiliateId.set(booking.affiliateId, []);
          }
          bookingsByAffiliateId.get(booking.affiliateId).push(booking);
        }
        if (booking.couponCode) {
          if (!bookingsByCouponCode.has(booking.couponCode)) {
            bookingsByCouponCode.set(booking.couponCode, []);
          }
          bookingsByCouponCode.get(booking.couponCode).push(booking);
        }
        if (booking.affiliateCode) {
          if (!bookingsByAffiliateCode.has(booking.affiliateCode)) {
            bookingsByAffiliateCode.set(booking.affiliateCode, []);
          }
          bookingsByAffiliateCode.get(booking.affiliateCode).push(booking);
        }
      });

      // Group umrah orders by affiliateId
      allUmrahOrders.forEach((order) => {
        if (order.affiliateId) {
          if (!umrahByAffiliateId.has(order.affiliateId)) {
            umrahByAffiliateId.set(order.affiliateId, []);
          }
          umrahByAffiliateId.get(order.affiliateId).push(order);
        }
      });

      // Calculate statistics for each marketer using the pre-fetched data
      const marketersWithStats = marketersData.map((marketer) => {
        try {
          const marketerCouponCode = marketer.couponCode;
          const marketerAffiliateCode = marketer.affiliateCode;
          let bookings = [];

          // Get bookings by affiliateId
          const bookingsById = bookingsByAffiliateId.get(marketer.id) || [];
          bookings = [...bookingsById];

          // Also get bookings by couponCode (avoid duplicates)
          if (marketerCouponCode) {
            const bookingsByCode = bookingsByCouponCode.get(marketerCouponCode) || [];
            const existingIds = new Set(bookings.map((o) => o.id));
            bookingsByCode.forEach((order) => {
              if (!existingIds.has(order.id)) {
                bookings.push(order);
                existingIds.add(order.id);
              }
            });
          }

          // Also get bookings by affiliateCode (avoid duplicates)
          if (marketerAffiliateCode) {
            const bookingsByAffCode = bookingsByAffiliateCode.get(marketerAffiliateCode) || [];
            const existingIds = new Set(bookings.map((o) => o.id));
            bookingsByAffCode.forEach((order) => {
              if (!existingIds.has(order.id)) {
                bookings.push(order);
                existingIds.add(order.id);
              }
            });
          }

          // Get umrah orders
          const umrahOrders = umrahByAffiliateId.get(marketer.id) || [];

          // Combine all orders
          const allOrders = [...bookings, ...umrahOrders];

            // Filter eligible orders based on commissionApplyWhen
            const commissionApplyWhen =
              marketer.commissionApplyWhen || "completed";
            const eligibleOrders = allOrders.filter((order) => {
              // Flight searches are special - they may not have productName/productId
              const isFlightSearch = order.productType === "flight_search";

              // Exclude orders without productName or productId (invalid orders)
              // Exception: flight searches are allowed without productName/productId
              if (!isFlightSearch && !order.productName && !order.productId) {
                return false;
              }

              // Check price for all orders (not just umrah submissions)
              const price =
                parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
              const hasValidPrice =
                price > 0 &&
                order.totalPrice &&
                order.totalPrice !== null &&
                order.totalPrice !== 1260;

              // Exclude orders without productName AND without valid price
              // (Orders with productName but no price are still included for umrah submissions)
              // Exception: flight searches are allowed even without productName
              if (!isFlightSearch && !order.productName && !hasValidPrice) {
                return false;
              }

              // For umrah submissions, check if price is missing or zero
              // If price is missing (null, undefined, or 0), exclude from commission calculation
              // Note: Price 1260 is already converted to null in fetchOrders, so we only check for null/0 here
              if (order.orderType === "umrahSubmission") {
                // Exclude if price is 0, null, or undefined (price 1260 is already converted to null)
                if (price === 0 || !order.totalPrice || order.totalPrice === null) {
                  // Exclude from eligible orders if price is missing
                  return false;
                }
              }

              // For umrah submissions, also check the original status field
              const isUmrahSubmission = order.orderType === "umrahSubmission";
              const isApproved = isUmrahSubmission
                ? order.status === "approved" || order.status === "completed"
                : false;
              const isCompleted =
                order.orderStatus === "completed" ||
                (isUmrahSubmission && isApproved);

              // Check status based on commissionApplyWhen
              if (commissionApplyWhen === "new") {
                // For "new": paid but not completed
                const isPaidButNotCompleted =
                  (order.paymentStatus === "paid" ||
                    order.paymentStatus === "pending_review") &&
                  !isCompleted;
                return isPaidButNotCompleted;
              } else if (commissionApplyWhen === "completed") {
                // For "completed": fully completed
                return isCompleted;
              } else if (commissionApplyWhen === "paid") {
                // Handle legacy "paid" option - include all paid orders (including completed)
                const isPaid =
                  order.paymentStatus === "paid" ||
                  order.paymentStatus === "pending_review" ||
                  isCompleted;
                return isPaid;
              }
              // Default: include all orders if setting is not recognized
              return true;
            });

            const totalOrders = eligibleOrders.length;
            const totalSales = eligibleOrders.reduce((sum, order) => {
              const price =
                parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
              // Only add price if it exists and is not null
              if (price > 0 && order.totalPrice && order.totalPrice !== null) {
                return sum + price;
              }
              return sum;
            }, 0);

            // Calculate commission
            const commissionRate =
              marketer.commissionRate || marketer.commissionValue || 0;
            let totalCommission = 0;

            if (marketer.commissionType === "percentage") {
              totalCommission = totalSales * (commissionRate / 100);
            } else {
              totalCommission = totalOrders * commissionRate;
            }

          return {
            ...marketer,
            totalOrders,
            totalSales,
            totalCommission: totalCommission || 0,
          };
        } catch (err) {
          console.error(
            `Error calculating stats for marketer ${marketer.id}:`,
            err
          );
          return {
            ...marketer,
            totalOrders: 0,
            totalSales: 0,
            totalCommission: 0,
          };
        }
      });

      setMarketers(marketersWithStats);
    } catch (err) {
      console.error("Error fetching marketers:", err);

      // Check if it's a network/connection error
      if (
        err.code === "unavailable" ||
        err.message?.includes("offline") ||
        err.message?.includes("Failed to get document")
      ) {
        setError(
          "⚠️ لا يمكن الاتصال بخادم قاعدة البيانات. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى."
        );
      } else {
        setError("حدث خطأ في تحميل البيانات");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedMarketers = [...marketers].sort((a, b) => {
    if (!sortField) return 0;

    let aValue = a[sortField];
    let bValue = b[sortField];

    if (sortField === "createdAt") {
      aValue = aValue?.toDate
        ? aValue.toDate().getTime()
        : new Date(aValue || 0).getTime();
      bValue = bValue?.toDate
        ? bValue.toDate().getTime()
        : new Date(bValue || 0).getTime();
    } else if (sortField === "totalCommission" || sortField === "totalSales") {
      aValue = parseFloat(aValue) || 0;
      bValue = parseFloat(bValue) || 0;
    } else if (sortField === "totalOrders") {
      aValue = parseInt(aValue) || 0;
      bValue = parseInt(bValue) || 0;
    } else {
      aValue = String(aValue || "").toLowerCase();
      bValue = String(bValue || "").toLowerCase();
    }

    if (sortDirection === "asc") {
      return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
    } else {
      return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
    }
  });

  const filteredMarketers = sortedMarketers.filter((marketer) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const name = (marketer.name || "").toLowerCase();
      const phone = (
        marketer.phone ||
        marketer.phoneNumber ||
        ""
      ).toLowerCase();
      const email = (marketer.email || "").toLowerCase();
      if (
        !name.includes(query) &&
        !phone.includes(query) &&
        !email.includes(query)
      ) {
        return false;
      }
    }

    // Status filter
    if (filterStatus === "active") {
      return marketer.isActive !== false;
    } else if (filterStatus === "inactive") {
      return marketer.isActive === false;
    }

    return true;
  });

  const handleToggleSelect = (marketerId) => {
    setSelectedMarketers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(marketerId)) {
        newSet.delete(marketerId);
      } else {
        newSet.add(marketerId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedMarketers.size === filteredMarketers.length) {
      setSelectedMarketers(new Set());
    } else {
      setSelectedMarketers(new Set(filteredMarketers.map((m) => m.id)));
    }
  };

  const handleDeleteMarketers = async () => {
    if (selectedMarketers.size === 0) {
      alert("يرجى اختيار مسوق واحد على الأقل للحذف");
      return;
    }

    if (
      !window.confirm(
        `هل أنت متأكد من حذف ${selectedMarketers.size} مسوق؟\n\nلا يمكن التراجع عن هذا الإجراء.`
      )
    ) {
      return;
    }

    try {
      const deletePromises = Array.from(selectedMarketers).map((marketerId) =>
        deleteDoc(doc(db, "affiliates", marketerId))
      );
      await Promise.all(deletePromises);

      setMarketers((prev) => prev.filter((m) => !selectedMarketers.has(m.id)));
      setSelectedMarketers(new Set());
      alert(`تم حذف ${selectedMarketers.size} مسوق بنجاح`);
    } catch (err) {
      console.error("Error deleting marketers:", err);
      alert("حدث خطأ في حذف المسوقين");
    }
  };

  const handleToggleStatus = async (marketerId, currentStatus) => {
    try {
      const newStatus = !currentStatus;

      // Get marketer data
      const marketer = marketers.find((m) => m.id === marketerId);
      if (!marketer) {
        alert("المسوق غير موجود");
        return;
      }

      // If activating, create/update discount code
      if (newStatus && marketer.commissionType === "percentage" && marketer.commissionValue > 0) {
        const couponCode = marketer.couponCode || marketer.affiliateCode || marketerId;

        // Create or update discount code
        await setDoc(doc(db, "discountCodes", couponCode), {
          type: "percent",
          value: marketer.commissionValue,
          categories: ["المتجر"], // Default to store, can be expanded
          affiliateId: marketerId,
          affiliateName: marketer.name,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else if (!newStatus) {
        // If deactivating, remove discount code if it exists
        const couponCode = marketer.couponCode || marketer.affiliateCode || marketerId;
        try {
          const discountCodeRef = doc(db, "discountCodes", couponCode);
          const discountCodeSnap = await getDoc(discountCodeRef);
          if (discountCodeSnap.exists() && discountCodeSnap.data().affiliateId === marketerId) {
            await deleteDoc(discountCodeRef);
          }
        } catch (err) {
          // Ignore if discount code doesn't exist
          console.log("Discount code not found or already deleted");
        }
      }

      await updateDoc(doc(db, "affiliates", marketerId), {
        isActive: newStatus,
        updatedAt: new Date().toISOString(),
      });

      setMarketers((prev) =>
        prev.map((m) =>
          m.id === marketerId ? { ...m, isActive: newStatus } : m
        )
      );

      alert(newStatus ? "تم تفعيل المسوق وإنشاء كود الخصم بنجاح" : "تم إلغاء تفعيل المسوق بنجاح");
    } catch (err) {
      console.error("Error updating marketer status:", err);
      alert("حدث خطأ في تحديث حالة المسوق");
    }
  };

  const handleCopyAffiliateLink = async (marketer) => {
    try {
      // Use affiliateCode if available, otherwise fall back to couponCode or id
      const affiliateCode = marketer.affiliateCode || marketer.couponCode || marketer.id;
      const affiliateLink = `http://localhost:5173/affiliate/${affiliateCode}`;
      await navigator.clipboard.writeText(affiliateLink);
      alert(`✅ تم نسخ رابط التسويق بالعمولة:\n${affiliateLink}`);
    } catch (err) {
      console.error("Error copying affiliate link:", err);
      // Fallback for older browsers
      const affiliateCode = marketer.affiliateCode || marketer.couponCode || marketer.id;
      const affiliateLink = `http://localhost:5173/affiliate/${affiliateCode}`;
      const textArea = document.createElement("textarea");
      textArea.value = affiliateLink;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        alert(`✅ تم نسخ رابط التسويق بالعمولة:\n${affiliateLink}`);
      } catch (err) {
        alert(`❌ فشل نسخ الرابط. الرابط هو:\n${affiliateLink}`);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleExportAll = () => {
    try {
      const headers = [
        "اسم المسوق",
        "الدولة",
        "تاريخ الإنشاء",
        "العمولة (SAR)",
        "عدد الطلبات",
        "حالة الحساب",
        "البريد الإلكتروني",
        "رقم الهاتف",
      ];

      const rows = filteredMarketers.map((marketer) => {
        return [
          marketer.name || "غير محدد",
          marketer.country || "غير محدد",
          formatDate(marketer.createdAt),
          formatPrice(marketer.totalCommission || 0),
          marketer.totalOrders || 0,
          marketer.isActive !== false ? "نشط" : "غير نشط",
          marketer.email || "غير محدد",
          marketer.phone || marketer.phoneNumber || "غير محدد",
        ];
      });

      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `المسوقين_${new Date().toISOString().split("T")[0]}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      alert(`✅ تم تصدير ${filteredMarketers.length} مسوق بنجاح`);
    } catch (err) {
      console.error("Error exporting marketers:", err);
      alert("❌ حدث خطأ في تصدير البيانات");
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "غير محدد";
    const date = dateString?.toDate
      ? dateString.toDate()
      : new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatPrice = (price) => {
    if (!price) return "0.00";
    return parseFloat(price).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const activeCount = marketers.filter((m) => m.isActive !== false).length;
  const inactiveCount = marketers.filter((m) => m.isActive === false).length;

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
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              التسويق بالعمولة
            </h1>
            <p className="text-gray-600 mt-1">جميع المسوقين في متجرك هنا</p>
          </div>
          <button
            onClick={fetchMarketers}
            disabled={loading}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              loading
                ? "bg-gray-400 text-white cursor-not-allowed"
                : "bg-purple-600 text-white hover:bg-purple-700 cursor-pointer"
            }`}
          >
            <FaSync className={loading ? "animate-spin" : ""} />
            <span>تحديث البيانات</span>
          </button>
        </div>

        {/* Top Controls */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Left Side - Add Marketer Button */}
            <button
              onClick={() => navigate("/admin/affiliate-marketing/add")}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
            >
              <FaPlus />
              <span>إضافة مسوق</span>
            </button>

            {/* Center - Search and Filter */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="ابحث بواسطة اسم المسوق، رقم هاتفه، أو بالبريد الإلكتروني"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Right Side - Filter */}
            <div className="relative filter-dropdown-container">
              <button
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
              >
                <FaFilter />
                <span>تصفية المسوقين</span>
                {showFilterDropdown ? (
                  <FaChevronUp className="text-sm" />
                ) : (
                  <FaChevronDown className="text-sm" />
                )}
              </button>
              {showFilterDropdown && (
                <div className="absolute left-0 top-full mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-20 p-4 min-w-[200px]">
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setFilterStatus("all");
                        setShowFilterDropdown(false);
                      }}
                      className={`w-full text-right px-3 py-2 rounded-lg transition-colors ${
                        filterStatus === "all"
                          ? "bg-purple-100 text-purple-700 font-semibold"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      الكل
                    </button>
                    <button
                      onClick={() => {
                        setFilterStatus("active");
                        setShowFilterDropdown(false);
                      }}
                      className={`w-full text-right px-3 py-2 rounded-lg transition-colors ${
                        filterStatus === "active"
                          ? "bg-blue-100 text-blue-700 font-semibold"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      نشط
                    </button>
                    <button
                      onClick={() => {
                        setFilterStatus("inactive");
                        setShowFilterDropdown(false);
                      }}
                      className={`w-full text-right px-3 py-2 rounded-lg transition-colors ${
                        filterStatus === "inactive"
                          ? "bg-gray-100 text-gray-700 font-semibold"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      غير نشط
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Items Per Page and Summary */}
          <div className="flex flex-col md:flex-row items-center justify-between mt-4 gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-700">
                  عدد المسوقين المعروض في الصفحة
                </label>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={handleExportAll}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
              >
                <FaDownload />
                <span>تصدير جميع المسوقين</span>
              </button>
            </div>
          </div>

          {/* Summary Statistics */}
          <div className="flex items-center gap-6 mt-4 pt-4 border-t">
            <button
              onClick={() => setFilterStatus("all")}
              className={`px-4 py-2 font-medium transition-colors cursor-pointer ${
                filterStatus === "all"
                  ? "text-purple-600 border-b-2 border-purple-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              الكل {marketers.length}
            </button>
            <button
              onClick={() => setFilterStatus("active")}
              className={`px-4 py-2 font-medium transition-colors cursor-pointer ${
                filterStatus === "active"
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              نشط {activeCount}
            </button>
            <button
              onClick={() => setFilterStatus("inactive")}
              className={`px-4 py-2 font-medium transition-colors cursor-pointer ${
                filterStatus === "inactive"
                  ? "text-gray-600 border-b-2 border-gray-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              غير نشط {inactiveCount}
            </button>
          </div>

          {/* Delete Selected Button */}
          {selectedMarketers.size > 0 && (
            <div className="mt-4">
              <button
                onClick={handleDeleteMarketers}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors cursor-pointer"
              >
                <FaTrash />
                <span>حذف المسوقين ({selectedMarketers.size})</span>
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg w-full shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700 text-sm font-semibold">
                  <th className="py-4 px-4 text-center w-[5%]">
                    <input
                      type="checkbox"
                      checked={
                        filteredMarketers.length > 0 &&
                        selectedMarketers.size === filteredMarketers.length
                      }
                      onChange={handleSelectAll}
                      className="cursor-pointer"
                    />
                  </th>
                  <th
                    className="py-4 px-4 text-center w-[20%] cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      اسم المسوق
                      {sortField === "name" && (
                        <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="py-4 px-4 text-center w-[12%] cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort("country")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      الدولة
                      {sortField === "country" && (
                        <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="py-4 px-4 text-center w-[12%] cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort("createdAt")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      تاريخ الإنشاء
                      {sortField === "createdAt" && (
                        <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="py-4 px-4 text-center w-[12%] cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort("totalCommission")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      العمولة
                      {sortField === "totalCommission" && (
                        <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="py-4 px-4 text-center w-[12%] cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort("totalOrders")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      عدد الطلبات
                      {sortField === "totalOrders" && (
                        <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="py-4 px-4 text-center w-[12%] cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort("isActive")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      حالة الحساب
                      {sortField === "isActive" && (
                        <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-4 text-center w-[15%]">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredMarketers.slice(0, itemsPerPage).map((marketer) => (
                  <tr
                    key={marketer.id}
                    className="hover:bg-gray-50 transition-colors border-b border-gray-100"
                  >
                    <td className="py-4 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={selectedMarketers.has(marketer.id)}
                        onChange={() => handleToggleSelect(marketer.id)}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="py-4 px-4 text-sm font-medium text-center">
                      <button
                        onClick={() =>
                          navigate(`/admin/affiliate-marketing/${marketer.id}`)
                        }
                        className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                      >
                        {marketer.name || "غير محدد"}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-sm text-center">
                      {marketer.country || "غير محدد"}
                    </td>
                    <td className="py-4 px-4 text-sm text-gray-600 text-center">
                      {formatDate(marketer.createdAt)}
                    </td>
                    <td className="py-4 px-4 text-sm text-center">
                      <div className="text-green-600 font-semibold">
                        SAR {formatPrice(marketer.totalCommission || 0)}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm text-center">
                      {marketer.totalOrders || 0}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={marketer.isActive !== false}
                          onChange={() =>
                            handleToggleStatus(marketer.id, marketer.isActive)
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                      </label>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                          title="ملف"
                        >
                          <FaFileAlt />
                        </button>
                        <button
                          onClick={() => handleCopyAffiliateLink(marketer)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                          title="نسخ رابط التسويق بالعمولة"
                        >
                          <FaLink />
                        </button>
                        <button
                          onClick={() =>
                            navigate(
                              `/admin/affiliate-marketing/${marketer.id}`
                            )
                          }
                          className="px-3 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer text-sm"
                        >
                          تفاصيل
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {filteredMarketers.length === 0 && (
          <div className="text-center py-10 bg-white rounded-lg shadow-md">
            <p className="text-gray-500 text-lg">
              {searchQuery
                ? "لا توجد نتائج للبحث"
                : "لا توجد مسوقين في الوقت الحالي"}
            </p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminAffiliateMarketing;
