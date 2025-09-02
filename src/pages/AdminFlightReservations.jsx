import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import { deleteFlightBooking } from "../services/flightApi";
import {
  FaPlane,
  FaUser,
  FaPhone,
  FaEnvelope,
  FaCalendarAlt,
  FaEdit,
  FaTrash,
  FaCheck,
  FaTimes,
  FaSearch,
  FaImage,
  FaFile,
  FaEye,
} from "react-icons/fa";
import {
  doc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";

const AdminFlightReservations = () => {
  const [searches, setSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSearch, setSelectedSearch] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const orderStatuses = [
    { value: "pending", label: "جاري التجهيز" },
    { value: "ready", label: "جاهز" },
    { value: "completed", label: "مكتمل" },
    { value: "cancelled", label: "ملغي" },
  ];

  const paymentStatuses = [
    { value: "unpaid", label: "غير مدفوع" },
    { value: "pending_review", label: "جاري مراجعة الحوالة" },
    { value: "paid", label: "مدفوع" },
  ];

  // Helper functions to safely access search data
  const getSearchFrom = (search) => {
    return search.from || "-";
  };

  const getSearchTo = (search) => {
    return search.to || "-";
  };

  const getSearchTripType = (search) => {
    return search.tripType || "oneWay";
  };

  const getSearchDepartureDate = (search) => {
    return search.departureDate;
  };

  const getSearchReturnDate = (search) => {
    return search.returnDate;
  };

  const getSearchPassengers = (search) => {
    const passengers = search.passengers;
    if (!passengers) return { adults: 0, children: 0, infants: 0 };

    return {
      adults: passengers.adults || 0,
      children: passengers.children || 0,
      infants: passengers.infants || 0,
    };
  };

  const getSearchCabinClass = (search) => {
    return search.cabinClass || "economy";
  };

  const getUserName = (search) => {
    return search.userName || "-";
  };

  const getUserEmail = (search) => {
    return search.userEmail || "-";
  };

  const getUserPhone = (search) => {
    return search.userPhone || "-";
  };

  // Generate sequential order ID based on creation order
  const generateOrderId = (search) => {
    // Sort all searches by createdAt timestamp to get the correct order
    const sortedSearches = [...searches].sort((a, b) => {
      const dateA = new Date(a.createdAt || 0);
      const dateB = new Date(b.createdAt || 0);
      return dateA - dateB; // Oldest first
    });

    // Find the index of the current search in the sorted array
    const orderIndex = sortedSearches.findIndex((s) => s.id === search.id);

    // Generate sequential ID (GF01, GF02, etc.)
    const number = (orderIndex + 1).toString().padStart(2, "0");
    return `GF${number}`;
  };

  // Helper function to safely handle dates
  const formatDate = (dateValue) => {
    if (!dateValue) return "-";

    try {
      // If it's a Firestore Timestamp, convert it
      if (dateValue.toDate && typeof dateValue.toDate === "function") {
        return new Date(dateValue.toDate()).toLocaleDateString("en-GB");
      }

      // If it's already a Date object
      if (dateValue instanceof Date) {
        return dateValue.toLocaleDateString("en-GB");
      }

      // If it's an ISO string or other date format
      return new Date(dateValue).toLocaleDateString("en-GB");
    } catch (error) {
      console.error("Error formatting date:", error, dateValue);
      return "-";
    }
  };

  // Helper function to render dynamic field values
  const renderDynamicFieldValue = (fieldName, value) => {
    if (!value) return "-";

    // Handle file/image objects with URLs
    if (typeof value === "object" && value.name) {
      return (
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          {value.type && value.type.startsWith("image/") ? (
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <FaImage className="text-blue-600" />
              <span className="text-sm">{value.name}</span>
              {value.url ? (
                <button
                  onClick={() => {
                    setSelectedImage({
                      url: value.url,
                      name: value.name,
                      type: value.type,
                    });
                    setShowImageModal(true);
                  }}
                  className="text-blue-600 hover:text-blue-800 text-xs flex items-center space-x-1 rtl:space-x-reverse"
                >
                  <FaEye />
                  <span>عرض الصورة</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    alert(
                      `الصورة "${value.name}" تحتاج إلى رفعها إلى النظام أولاً لعرضها`
                    );
                  }}
                  className="text-blue-600 hover:text-blue-800 text-xs flex items-center space-x-1 rtl:space-x-reverse"
                >
                  <FaEye />
                  <span>عرض</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <FaFile className="text-gray-600" />
              <span className="text-sm">{value.name}</span>
              {value.url && (
                <a
                  href={value.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-xs"
                >
                  تحميل الملف
                </a>
              )}
            </div>
          )}
        </div>
      );
    }

    // Handle simple string values that might be image filenames
    if (
      typeof value === "string" &&
      (value.includes(".png") ||
        value.includes(".jpg") ||
        value.includes(".jpeg") ||
        value.includes(".gif") ||
        value.includes(".webp"))
    ) {
      return (
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <FaImage className="text-blue-600" />
          <span className="text-sm">{value}</span>
          <button
            onClick={() => {
              alert(
                `الصورة "${value}" تحتاج إلى رفعها إلى النظام أولاً لعرضها`
              );
            }}
            className="text-blue-600 hover:text-blue-800 text-xs flex items-center space-x-1 rtl:space-x-reverse"
          >
            <FaEye />
            <span>عرض</span>
          </button>
        </div>
      );
    }

    // Handle arrays (checkboxes)
    if (Array.isArray(value)) {
      return value.length > 0 ? value.join(", ") : "-";
    }

    // Handle regular values
    return String(value);
  };

  useEffect(() => {
    loadSearches();
  }, [sortBy, sortOrder]);

  const loadSearches = async () => {
    try {
      setLoading(true);

      // Get all flight searches first (without complex sorting)
      const q = query(
        collection(db, "bookings"),
        where("productType", "==", "flight_search")
      );
      const querySnapshot = await getDocs(q);
      let flightSearches = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        tempOrderStatus: undefined,
        tempPaymentStatus: undefined,
      }));

      // Apply sorting in JavaScript (more efficient for smaller datasets)
      flightSearches.sort((a, b) => {
        let aValue, bValue;

        switch (sortBy) {
          case "createdAt":
            aValue = new Date(a.createdAt || 0);
            bValue = new Date(b.createdAt || 0);
            break;
          case "departureDate":
            aValue = new Date(a.departureDate || 0);
            bValue = new Date(b.departureDate || 0);
            break;
          case "userName":
            aValue = (a.userName || "").toLowerCase();
            bValue = (b.userName || "").toLowerCase();
            break;
          case "orderStatus":
            aValue = a.orderStatus || "";
            bValue = b.orderStatus || "";
            break;
          default:
            aValue = new Date(a.createdAt || 0);
            bValue = new Date(b.createdAt || 0);
        }

        if (sortOrder === "asc") {
          return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        } else {
          return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
        }
      });

      setSearches(flightSearches);
      console.log("Loaded flight searches:", flightSearches);
    } catch (error) {
      console.error("Error loading flight searches:", error);
      setError("حدث خطأ أثناء تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (searchId, newStatus, type) => {
    try {
      console.log("Updating flight search status:", {
        searchId,
        newStatus,
        type,
      });

      const searchRef = doc(db, "bookings", searchId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current search data
      const search = searches.find((s) => s.id === searchId);
      if (!search) {
        console.error("Flight search not found:", searchId);
        return;
      }

      // Prepare the update object
      const updateData = {
        [updateField]: newStatus,
        updatedAt: new Date().toISOString(),
        lastStatusUpdate: new Date().toISOString(),
        lastStatusUpdateType: type,
        previousStatus: search[updateField],
      };

      // If marking as paid, ensure we clear the pending_review status
      if (type === "payment" && newStatus === "paid") {
        updateData.paymentStatus = "paid";
        updateData.orderStatus = "completed";
      }

      console.log("Updating flight search with data:", updateData);

      // Update Firestore
      await updateDoc(searchRef, updateData);

      // Update local state and clear temporary status
      setSearches((prevSearches) => {
        const updatedSearches = prevSearches.map((s) =>
          s.id === searchId
            ? {
                ...s,
                [updateField]: newStatus,
                [`temp${type === "order" ? "Order" : "Payment"}Status`]:
                  undefined,
              }
            : s
        );
        console.log(
          "Updated flight search state:",
          updatedSearches.find((s) => s.id === searchId)
        );
        return updatedSearches;
      });

      // Show success message
      const statusLabel =
        type === "order"
          ? orderStatuses.find((s) => s.value === newStatus)?.label
          : paymentStatuses.find((s) => s.value === newStatus)?.label;

      alert(
        `تم تحديث ${
          type === "order" ? "حالة الطلب" : "حالة الدفع"
        } إلى ${statusLabel}`
      );

      // Refresh the data
      await loadSearches();
    } catch (error) {
      console.error("Error updating flight search status:", error);
      setError("حدث خطأ أثناء تحديث الحالة");
    }
  };

  const handleDelete = async (searchId) => {
    try {
      await deleteFlightBooking(searchId);
      setSearches((prev) => prev.filter((search) => search.id !== searchId));
      setShowDeleteModal(false);
      setSelectedSearch(null);
      alert("تم حذف الطلب بنجاح");
    } catch (error) {
      console.error("Error deleting search:", error);
      setError("حدث خطأ أثناء حذف البحث");
    }
  };

  const handleDeleteClick = (search) => {
    setSelectedSearch(search);
    setShowDeleteModal(true);
  };

  const getAirportName = (code) => {
    const airports = {
      JED: "جدة - الملك عبدالعزيز",
      RUH: "الرياض - الملك خالد",
      DMM: "الدمام - الملك فهد",
      MED: "المدينة المنورة - الأمير محمد بن عبدالعزيز",
      TUU: "تبوك",
      AHB: "أبها",
      TIF: "الطائف",
      ELQ: "القصيم",
      URY: "عرعر",
      HAS: "حائل",
      GIZ: "جيزان",
      BHH: "الباحة",
      DXB: "دبي الدولي",
      AUH: "أبو ظبي الدولي",
      SHJ: "الشارقة",
      RKT: "رأس الخيمة",
      FJR: "الفجيرة",
      AJM: "عجمان",
      DOH: "الدوحة الدولي",
      KWI: "الكويت الدولي",
      BAH: "البحرين الدولي",
      MCT: "مسقط الدولي",
      SLL: "صلالة",
      AMM: "عمان - الملكة علياء",
      AQJ: "العقبة",
      BEY: "بيروت الدولي",
      CAI: "القاهرة الدولي",
      HRG: "الغردقة",
      SSH: "شرم الشيخ",
      LXR: "الأقصر",
      ASW: "أسوان",
      ALY: "الإسكندرية",
      IST: "إسطنبول الدولي",
      SAW: "إسطنبول صبيحة",
      ESB: "أنقرة",
      AYT: "أنطاليا",
      ADB: "إزمير",
      IKA: "طهران الإمام الخميني",
      THR: "طهران مهرآباد",
      MHD: "مشهد",
      SYZ: "شيراز",
      TBZ: "تبريز",
      BGW: "بغداد الدولي",
      BSR: "البصرة",
      EBL: "أربيل",
      DAM: "دمشق الدولي",
      ALP: "حلب",
      SAH: "صنعاء الدولي",
      ADE: "عدن",
      TLV: "تل أبيب بن غوريون",
    };
    return airports[code] || code;
  };

  const getCabinClassLabel = (value) => {
    const classes = {
      economy: "الاقتصادية",
      premiumEconomy: "الاقتصادية المميزة",
      business: "رجال الأعمال",
      first: "الدرجة الأولى",
    };
    return classes[value] || value;
  };

  // Get dynamic fields from the first search (assuming they're consistent)
  const getDynamicFields = () => {
    if (searches.length === 0) return [];

    const firstSearch = searches[0];
    const staticFields = [
      "from",
      "to",
      "departureDate",
      "returnDate",
      "tripType",
      "passengers",
      "cabinClass",
      "userName",
      "userEmail",
      "userPhone",
      "productType",
      "orderStatus",
      "paymentStatus",
      "createdAt",
      "updatedAt",
      "userId",
      "tempOrderStatus",
      "tempPaymentStatus",
      "lastStatusUpdate",
      "lastStatusUpdateType",
      "previousStatus",
      "id",
    ];

    return Object.keys(firstSearch).filter(
      (key) => !staticFields.includes(key)
    );
  };

  const filteredSearches = searches.filter((search) => {
    if (filterStatus === "all") return true;
    return search.orderStatus === filterStatus;
  });

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  const dynamicFields = getDynamicFields();

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              إدارة طلبات البحث عن الطيران
            </h1>
            <p className="text-gray-600 mt-2">
              عرض وإدارة جميع طلبات البحث عن الطيران
            </p>
          </div>
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            {/* Sort Controls */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="createdAt">تاريخ الطلب</option>
              <option value="departureDate">تاريخ المغادرة</option>
              <option value="userName">اسم المستخدم</option>
              <option value="orderStatus">حالة الطلب</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="desc">تنازلي</option>
              <option value="asc">تصاعدي</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">جميع الطلبات</option>
              <option value="pending">في الانتظار</option>
              <option value="ready">جاهز</option>
              <option value="completed">مكتمل</option>
              <option value="cancelled">ملغي</option>
            </select>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الطلبات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {filteredSearches.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المدفوعة</h3>
            <p className="text-2xl font-bold text-green-600">
              {
                filteredSearches.filter((s) => s.paymentStatus === "paid")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {
                filteredSearches.filter((s) => s.orderStatus === "pending")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المكتملة</h3>
            <p className="text-2xl font-bold text-blue-600">
              {
                filteredSearches.filter((s) => s.orderStatus === "completed")
                  .length
              }
            </p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Searches Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    رقم الطلب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    تفاصيل البحث
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    بيانات المستخدم
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    تواريخ الرحلة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المسافرون
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    فئة المقعد
                  </th>
                  {dynamicFields.length > 0 && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      حقول إضافية
                    </th>
                  )}
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    حالة الطلب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    حالة الدفع
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSearches.map((search) => (
                  <tr key={search.id} className="hover:bg-gray-50">
                    {/* Order ID */}
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {generateOrderId(search)}
                      </div>
                    </td>

                    {/* Search Details */}
                    <td className="px-6 py-4">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <FaSearch className="text-blue-600" />
                          <span className="font-medium">
                            {getAirportName(getSearchFrom(search))} →{" "}
                            {getAirportName(getSearchTo(search))}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p>
                            نوع الرحلة:{" "}
                            {getSearchTripType(search) === "roundTrip"
                              ? "ذهاب وعودة"
                              : "ذهاب فقط"}
                          </p>
                          <p>تاريخ الطلب: {formatDate(search.createdAt)}</p>
                        </div>
                      </div>
                    </td>

                    {/* User Details */}
                    <td className="px-6 py-4">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <FaUser className="text-green-600" />
                          <span className="font-medium">
                            {getUserName(search)}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p className="flex items-center space-x-2 rtl:space-x-reverse">
                            <FaEnvelope className="text-gray-400" />
                            {getUserEmail(search)}
                          </p>
                          <p className="flex items-center space-x-2 rtl:space-x-reverse">
                            <FaPhone className="text-gray-400" />
                            {getUserPhone(search)}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Flight Dates */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="space-y-1">
                        <div>
                          تاريخ المغادرة:{" "}
                          {getSearchDepartureDate(search)
                            ? new Date(
                                getSearchDepartureDate(search)
                              ).toLocaleDateString("en-GB")
                            : "-"}
                        </div>
                        {getSearchReturnDate(search) && (
                          <div>
                            تاريخ العودة:{" "}
                            {new Date(
                              getSearchReturnDate(search)
                            ).toLocaleDateString("en-GB")}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Passengers */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {(() => {
                        const passengers = getSearchPassengers(search);
                        return (
                          <div>
                            <p>البالغون: {passengers.adults}</p>
                            <p>الأطفال: {passengers.children}</p>
                            <p>الرضع: {passengers.infants}</p>
                            <p className="font-semibold">
                              الإجمالي:{" "}
                              {passengers.adults +
                                passengers.children +
                                passengers.infants}
                            </p>
                          </div>
                        );
                      })()}
                    </td>

                    {/* Cabin Class */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {getCabinClassLabel(getSearchCabinClass(search))}
                    </td>

                    {/* Dynamic Fields */}
                    {dynamicFields.length > 0 && (
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div className="space-y-1">
                          {dynamicFields.map((fieldName) => (
                            <div key={fieldName}>
                              <span className="font-medium">{fieldName}:</span>{" "}
                              {renderDynamicFieldValue(
                                fieldName,
                                search[fieldName]
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                    )}

                    {/* Order Status */}
                    <td className="px-6 py-4 text-sm min-w-[130px]">
                      <div className="flex flex-col gap-2">
                        <select
                          value={
                            search.tempOrderStatus ||
                            search.orderStatus ||
                            "pending"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;
                            setSearches((prev) =>
                              prev.map((s) =>
                                s.id === search.id
                                  ? { ...s, tempOrderStatus: newStatus }
                                  : s
                              )
                            );
                          }}
                          className="w-full py-2 px-4 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[hsl(173,100%,25%)]"
                        >
                          {orderStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {search.tempOrderStatus !== undefined &&
                          search.tempOrderStatus !== search.orderStatus && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `هل أنت متأكد من تغيير حالة الطلب إلى ${
                                      orderStatuses.find(
                                        (s) =>
                                          s.value === search.tempOrderStatus
                                      )?.label
                                    }؟`
                                  )
                                ) {
                                  handleStatusUpdate(
                                    search.id,
                                    search.tempOrderStatus,
                                    "order"
                                  );
                                }
                              }}
                              className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                            >
                              تأكيد
                            </button>
                          )}
                      </div>
                    </td>

                    {/* Payment Status */}
                    <td className="px-6 py-2 text-sm min-w-[130px]">
                      <div className="flex flex-col gap-2">
                        <select
                          value={
                            search.tempPaymentStatus ||
                            search.paymentStatus ||
                            "unpaid"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;
                            setSearches((prev) =>
                              prev.map((s) =>
                                s.id === search.id
                                  ? { ...s, tempPaymentStatus: newStatus }
                                  : s
                              )
                            );
                          }}
                          className="w-full py-2 px-4 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2"
                        >
                          {paymentStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {search.tempPaymentStatus !== undefined &&
                          search.tempPaymentStatus !== search.paymentStatus && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `هل أنت متأكد من تغيير حالة الدفع إلى ${
                                      paymentStatuses.find(
                                        (s) =>
                                          s.value === search.tempPaymentStatus
                                      )?.label
                                    }؟`
                                  )
                                ) {
                                  handleStatusUpdate(
                                    search.id,
                                    search.tempPaymentStatus,
                                    "payment"
                                  );
                                }
                              }}
                              className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                            >
                              تأكيد
                            </button>
                          )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <button
                          onClick={() => handleDeleteClick(search)}
                          className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                          title="حذف الطلب"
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

          {filteredSearches.length === 0 && (
            <div className="text-center py-12">
              <FaSearch className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                لا توجد طلبات بحث
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {filterStatus === "all"
                  ? "لم يتم العثور على أي طلبات بحث عن الطيران"
                  : `لا توجد طلبات بحث بحالة "${filterStatus}"`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedSearch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              تأكيد الحذف
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              هل أنت متأكد من حذف طلب البحث للمستخدم{" "}
              <strong>{getUserName(selectedSearch)}</strong>؟
              <br />
              <span className="text-red-600">
                هذا الإجراء لا يمكن التراجع عنه.
              </span>
            </p>

            <div className="flex justify-end space-x-3 rtl:space-x-reverse">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                onClick={() => handleDelete(selectedSearch.id)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {showImageModal && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                {selectedImage.name}
              </h3>
              <button
                onClick={() => {
                  setShowImageModal(false);
                  setSelectedImage(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes />
              </button>
            </div>

            <div className="text-center">
              <img
                src={selectedImage.url}
                alt={selectedImage.name}
                className="max-w-full max-h-[70vh] object-contain mx-auto rounded-lg shadow-lg"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "block";
                }}
              />
              <div
                className="hidden max-w-full max-h-[70vh] mx-auto rounded-lg shadow-lg bg-gray-100 flex items-center justify-center"
                style={{ display: "none" }}
              >
                <div className="text-center p-8">
                  <FaImage className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                  <p className="text-gray-500">لا يمكن عرض الصورة</p>
                  <a
                    href={selectedImage.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 mt-2 inline-block"
                  >
                    فتح في نافذة جديدة
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-4 text-center">
              <a
                href={selectedImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 rtl:space-x-reverse bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FaEye />
                <span>فتح في نافذة جديدة</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminFlightReservations;
