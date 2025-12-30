import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  query,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import {
  getPhoneNumber,
  getCustomerName,
  formatPhoneNumber,
} from "../utils/userProfileUtils";
import { FaEye, FaTrash } from "react-icons/fa";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";
import { generateOrderId, calculateCreationOrder } from "../utils/orderUtils";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useLocation } from "react-router-dom";

const AdminHotelPayments = () => {
  const [hotelBookings, setHotelBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exchangeRate, setExchangeRate] = useState("");
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] = useState(null);
  const { currentUser } = useAuth();

  // Load exchange rate when component mounts and set up real-time listener
  useEffect(() => {
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Set up real-time listener for exchange rate changes
    const unsubscribe = onSnapshot(
      settingsRef,
      (doc) => {
        if (doc.exists() && doc.data().rate) {
          const rate = doc.data().rate;

          setExchangeRate(rate);
        } else {
          // If no settings document exists, create it with default rate
          setDoc(settingsRef, {
            rate: 13.5,
            updatedAt: new Date().toISOString(),
          })
            .then(() => {

            })
            .catch((err) => {

            });
        }
      },
      (error) => {

      }
    );

    // Cleanup listener on component unmount
    return () => unsubscribe();
  }, []);


  const orderStatuses = [
    { value: "ready", label: "جاهز" },
    { value: "completed", label: "مكتمل" },
    { value: "cancelled", label: "ملغي" },
  ];

  const paymentStatuses = [
    { value: "unpaid", label: "غير مدفوع" },
    { value: "pending_review", label: "جاري مراجعة الحوالة" },
    { value: "paid", label: "مدفوع" },
  ];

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
      fetchHotelBookings();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchHotelBookings = async () => {
    try {
      setLoading(true);
      setError("");
      const bookingsQuery = query(collection(db, "bookings"));
      const bookingsSnapshot = await getDocs(bookingsQuery);
      const bookingsData = bookingsSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          tempOrderStatus: undefined,
          tempPaymentStatus: undefined,
          // Ensure payment status defaults to "unpaid" if not set
          paymentStatus: doc.data().paymentStatus || "unpaid",
        }))
        .filter((booking) => {
          // Only show hotel bookings with required fields
          return (
            booking.productType === "hotel" &&
            booking.productName &&
            booking.customerName &&
            booking.totalPrice
          );
        })
        .sort((a, b) => {
          // Sort by newest first
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

      // Calculate creation order and generate order IDs
      const allHotelBookingsQuery = query(
        collection(db, "bookings"),
        where("productType", "==", "hotel")
      );
      const allHotelBookingsSnapshot = await getDocs(allHotelBookingsQuery);
      const allHotelBookings = allHotelBookingsSnapshot.docs.map((docSnapshot) => ({
        id: docSnapshot.id,
        ...docSnapshot.data(),
      }));

      const bookingsWithOrderId = bookingsData.map((booking) => {
        const creationOrder = calculateCreationOrder(booking.id, allHotelBookings);
        const orderId = generateOrderId(booking, creationOrder);
        return {
          ...booking,
          creationOrder,
          orderId,
        };
      });

      setHotelBookings(bookingsWithOrderId);
    } catch (err) {

      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (bookingId, newStatus, type) => {
    try {

      const bookingRef = doc(db, "bookings", bookingId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current booking data
      const booking = hotelBookings.find((b) => b.id === bookingId);
      if (!booking) {

        return;
      }

      // Prepare the update object
      const updateData = {
        [updateField]: newStatus,
        updatedAt: new Date().toISOString(),
        lastStatusUpdate: new Date().toISOString(),
        lastStatusUpdateType: type,
        previousStatus: booking[updateField],
      };

      // If marking as paid, ensure we clear the pending_review status
      if (type === "payment" && newStatus === "paid") {
        updateData.paymentStatus = "paid";
        updateData.orderStatus = "completed";
      }

      // If order status is being changed to "completed", ensure it's properly set
      if (type === "order" && newStatus === "completed") {
        updateData.orderStatus = "completed";
      }

      // Update Firestore
      await updateDoc(bookingRef, updateData);

      // Update local state and clear temporary status
      setHotelBookings((prevBookings) => {
        const updatedBookings = prevBookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                [updateField]: newStatus,
                [`temp${type === "order" ? "Order" : "Payment"}Status`]:
                  undefined,
              }
            : b
        );
        return updatedBookings;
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
      await fetchHotelBookings();
    } catch (err) {

      setError("حدث خطأ في تحديث الحالة");
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
      try {
        const bookingRef = doc(db, "bookings", bookingId);
        await deleteDoc(bookingRef);

        // Update local state
        setHotelBookings((prevBookings) =>
          prevBookings.filter((booking) => booking.id !== bookingId)
        );
      } catch (err) {

        setError("حدث خطأ في حذف الطلب");
      }
    }
  };

  const handleViewDetails = (booking) => {
    setSelectedBookingDetails(booking);
    setShowDetailsModal(true);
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
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-6">
          مدفوعات الفنادق
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الحجوزات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {hotelBookings.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">غير مدفوع</h3>
            <p className="text-2xl font-bold text-red-600">
              {hotelBookings.filter((b) => b.paymentStatus === "unpaid").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">جاري المراجعة</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {
                hotelBookings.filter(
                  (b) => b.paymentStatus === "pending_review"
                ).length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">مدفوع</h3>
            <p className="text-2xl font-bold text-green-600">
              {hotelBookings.filter((b) => b.paymentStatus === "paid").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">مكتمل</h3>
            <p className="text-2xl font-bold text-blue-600">
              {
                hotelBookings.filter((b) => b.orderStatus === "completed")
                  .length
              }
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
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    رقم الطلب
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    اسم العميل
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    رقم الهاتف
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    التاريخ
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    تفاصيل الفندق
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    السعر
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    صورة الإيصال
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    حالة الطلب
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    حالة الدفع
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    تواريخ الإقامة
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {hotelBookings.map((booking) => {
                  const nights = booking.nights || 0;
                  // Try reading any detailed breakdown if it exists on the booking to reflect weekend pricing, etc.
                  const breakdown =
                    booking?.hotelData?.pricingBreakdown ||
                    booking?.hotelData?.breakdown ||
                    booking?.pricingBreakdown ||
                    null;
                  return (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">
                        <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                          {booking.orderId || "غير محدد"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {getCustomerName(booking)}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {formatPhoneNumber(getPhoneNumber(booking))}
                      </td>
                    <td className="py-3 px-4 text-sm">
                      {(() => {
                        const { date, time } = formatGregorianDateTime(
                          booking.createdAt || booking.updatedAt
                        );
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
                      <td className="py-3 px-4 text-sm">
                        <div className="space-y-1">
                          <div>
                            <strong>اسم الفندق:</strong> {booking.productName}
                          </div>
                          {booking.hotelData?.location && (
                            <div>
                              <strong>الموقع:</strong>{" "}
                              {booking.hotelData.location === "makkah"
                                ? "مكة المكرمة"
                                : booking.hotelData.location === "madinah"
                                ? "المدينة المنورة"
                                : booking.hotelData.location}
                            </div>
                          )}
                          {nights > 0 && (
                            <div>
                              <strong>عدد الليالي:</strong> {nights} ليلة
                            </div>
                          )}
                          {/* Room type: choose a single label */}
                          {(booking.roomCounts ||
                            booking.hotelData?.roomCounts) && (
                            <div className="text-xs text-gray-600">
                              <strong>نوع الغرفة:</strong>{" "}
                              {(() => {
                                const rc =
                                  booking.roomCounts ||
                                  booking.hotelData?.roomCounts ||
                                  {};
                                const order = [
                                  { key: "quadruple", label: "رباعي" },
                                  { key: "triple", label: "ثلاثي" },
                                  { key: "double", label: "زوجي" },
                                ];
                                const chosen = order
                                  .sort(
                                    (a, b) =>
                                      (rc[b.key] || 0) - (rc[a.key] || 0)
                                  )
                                  .find((e) => (rc[e.key] || 0) > 0);
                                return chosen ? chosen.label : "-";
                              })()}
                            </div>
                          )}
                          {/* Selected options moved to price cell */}
                          {booking.discountInfo && (
                            <div className="text-xs text-green-600">
                              <strong>خصم:</strong>{" "}
                              {booking.discountInfo.type === "percent"
                                ? `${booking.discountInfo.value}%`
                                : `${booking.discountInfo.value} ريال`}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-sm text-[hsl(173,100%,25%)]">
                        <div className="space-y-1">
                          <div>
                            {booking.selectedBank === "egyptian"
                              ? `${(
                                  booking.totalPrice * exchangeRate
                                ).toLocaleString("ar-EG")} جنيه`
                              : `${booking.totalPrice} ر.س`}
                          </div>
                          {/* Show weekend/normal breakdown only if provided by the booking data */}
                          {(booking.pricingDetails || breakdown) && (
                            <div className="text-xs text-gray-600">
                              {(() => {
                                const bd = booking.pricingDetails || breakdown;
                                if (!bd) return null;
                                const lines = [];
                                if (
                                  typeof bd.normalNights === "number" &&
                                  typeof bd.normalPricePerNight === "number"
                                ) {
                                  lines.push(
                                    <div key="normal">
                                      ليالي عادية: {bd.normalNights} ×{" "}
                                      {Math.round(bd.normalPricePerNight)} ر.س ={" "}
                                      {Math.round(
                                        bd.normalNights * bd.normalPricePerNight
                                      )}{" "}
                                      ر.س
                                    </div>
                                  );
                                }
                                if (
                                  typeof bd.weekendNights === "number" &&
                                  typeof bd.weekendPricePerNight === "number" &&
                                  bd.weekendNights > 0
                                ) {
                                  lines.push(
                                    <div key="weekend">
                                      ليالي نهاية الأسبوع (الخميس والجمعة):{" "}
                                      {bd.weekendNights} ×{" "}
                                      {Math.round(bd.weekendPricePerNight)} ر.س
                                      ={" "}
                                      {Math.round(
                                        bd.weekendNights *
                                          bd.weekendPricePerNight
                                      )}{" "}
                                      ر.س
                                    </div>
                                  );
                                }
                                return lines;
                              })()}
                            </div>
                          )}
                          {/* Selected options under price cell */}
                          {booking.selectedOptions &&
                            booking.selectedOptions.length > 0 && (
                              <div className="text-xs text-gray-600">
                                <strong>الخيارات المحددة:</strong>
                                {booking.selectedOptions.map(
                                  (option, index) => (
                                    <div key={index}>
                                      • {option.label || option.name}:{" "}
                                      {option.price} ر.س
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {booking.receiptImage || booking.receiptImageUrl ? (
                          <div className="flex flex-col items-center">
                            <img
                              src={
                                booking.receiptImage || booking.receiptImageUrl
                              }
                              alt="إيصال"
                              className="w-16 h-16 object-cover rounded-lg mb-1 cursor-pointer"
                              onClick={() =>
                                window.open(
                                  booking.receiptImage ||
                                    booking.receiptImageUrl,
                                  "_blank"
                                )
                              }
                            />
                            <a
                              href={
                                booking.receiptImage || booking.receiptImageUrl
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-xs"
                            >
                              عرض الصورة
                            </a>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">
                            لا يوجد إيصال
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm min-w-[130px]">
                        <div className="flex flex-col gap-2">
                          <select
                            value={
                              booking.tempOrderStatus ||
                              booking.orderStatus ||
                              "pending"
                            }
                            onChange={(e) => {
                              const newStatus = e.target.value;

                              setHotelBookings((prevBookings) =>
                                prevBookings.map((b) =>
                                  b.id === booking.id
                                    ? { ...b, tempOrderStatus: newStatus }
                                    : b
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
                          {booking.tempOrderStatus !== undefined &&
                            booking.tempOrderStatus !== booking.orderStatus && (
                              <button
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `هل أنت متأكد من تغيير حالة الحجز إلى ${
                                        orderStatuses.find(
                                          (s) =>
                                            s.value === booking.tempOrderStatus
                                        )?.label
                                      }؟`
                                    )
                                  ) {
                                    handleStatusChange(
                                      booking.id,
                                      booking.tempOrderStatus,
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
                      <td className="py-3 px-2 text-sm min-w-[130px]">
                        <div className="flex flex-col gap-2">
                          <select
                            value={
                              booking.tempPaymentStatus !== undefined
                                ? booking.tempPaymentStatus
                                : booking.paymentStatus || "unpaid"
                            }
                            onChange={(e) => {
                              const newStatus = e.target.value;

                              setHotelBookings((prevBookings) =>
                                prevBookings.map((b) =>
                                  b.id === booking.id
                                    ? { ...b, tempPaymentStatus: newStatus }
                                    : b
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
                          {booking.tempPaymentStatus !== undefined &&
                            booking.tempPaymentStatus !==
                              (booking.paymentStatus || "unpaid") && (
                              <button
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `هل أنت متأكد من تغيير حالة الدفع إلى ${
                                        paymentStatuses.find(
                                          (s) =>
                                            s.value ===
                                            booking.tempPaymentStatus
                                        )?.label
                                      }؟`
                                    )
                                  ) {
                                    handleStatusChange(
                                      booking.id,
                                      booking.tempPaymentStatus,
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
                      <td className="py-3 px-4 text-sm">
                        <div className="space-y-1">
                          <div>
                            <strong>الدخول:</strong>{" "}
                            {booking.checkInDate
                              ? new Date(
                                  booking.checkInDate
                                ).toLocaleDateString("en-GB")
                              : "-"}
                          </div>
                          <div>
                            <strong>المغادرة:</strong>{" "}
                            {booking.checkOutDate
                              ? new Date(
                                  booking.checkOutDate
                                ).toLocaleDateString("en-GB")
                              : "-"}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <button
                            onClick={() => handleViewDetails(booking)}
                            className="text-blue-600 cursor-pointer hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                            title="عرض تفاصيل الطلب"
                          >
                            <FaEye />
                          </button>
                          <button
                            onClick={() => handleDeleteBooking(booking.id)}
                            className="text-red-600 cursor-pointer hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                            title="حذف الطلب"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Hotel Booking Details Modal */}
        {showDetailsModal && selectedBookingDetails && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-[hsl(173,100%,25%)]">
                  تفاصيل حجز الفندق
                </h2>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 cursor-pointer hover:text-gray-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                  title="إغلاق"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Customer Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    معلومات العميل
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">اسم العميل:</span>
                      <p>{getCustomerName(selectedBookingDetails)}</p>
                    </div>
                    <div>
                      <span className="font-semibold">رقم الهاتف:</span>
                      <p>
                        {formatPhoneNumber(
                          getPhoneNumber(selectedBookingDetails)
                        )}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">البريد الإلكتروني:</span>
                      <p>
                        {selectedBookingDetails.customerEmail || "غير محدد"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Hotel Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    معلومات الفندق
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">اسم الفندق:</span>
                      <p>{selectedBookingDetails.productName}</p>
                    </div>
                    <div>
                      <span className="font-semibold">الموقع:</span>
                      <p>
                        {selectedBookingDetails.hotelData?.location === "makkah"
                          ? "مكة المكرمة"
                          : selectedBookingDetails.hotelData?.location ===
                            "madinah"
                          ? "المدينة المنورة"
                          : selectedBookingDetails.hotelData?.location ||
                            "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">عدد الليالي:</span>
                      <p>{selectedBookingDetails.nights || 0} ليلة</p>
                    </div>
                    <div>
                      <span className="font-semibold">نوع الغرفة:</span>
                      <p>
                        {(() => {
                          const rc =
                            selectedBookingDetails.roomCounts ||
                            selectedBookingDetails.hotelData?.roomCounts ||
                            {};
                          const order = [
                            { key: "quadruple", label: "رباعي" },
                            { key: "triple", label: "ثلاثي" },
                            { key: "double", label: "زوجي" },
                          ];
                          const chosen = order
                            .sort((a, b) => (rc[b.key] || 0) - (rc[a.key] || 0))
                            .find((e) => (rc[e.key] || 0) > 0);
                          return chosen ? chosen.label : "-";
                        })()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    تواريخ الإقامة
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">تاريخ الدخول:</span>
                      <p>
                        {selectedBookingDetails.checkInDate
                          ? new Date(
                              selectedBookingDetails.checkInDate
                            ).toLocaleDateString("en-GB")
                          : "-"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">تاريخ المغادرة:</span>
                      <p>
                        {selectedBookingDetails.checkOutDate
                          ? new Date(
                              selectedBookingDetails.checkOutDate
                            ).toLocaleDateString("en-GB")
                          : "-"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pricing */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    التفاصيل المالية
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">السعر الإجمالي:</span>
                      <p className="font-bold text-lg text-[hsl(173,100%,25%)]">
                        {selectedBookingDetails.selectedBank === "egyptian"
                          ? `${(
                              selectedBookingDetails.totalPrice * exchangeRate
                            ).toLocaleString("ar-EG")} جنيه`
                          : `${selectedBookingDetails.totalPrice} ر.س`}
                      </p>
                    </div>

                    {/* Detailed Pricing Breakdown */}
                    {(selectedBookingDetails.pricingDetails ||
                      selectedBookingDetails.hotelData?.pricingDetails) && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-800 mb-3">
                          تفاصيل التسعير:
                        </h4>
                        <div className="space-y-2 text-sm">
                          {(() => {
                            const pricingDetails =
                              selectedBookingDetails.pricingDetails ||
                              selectedBookingDetails.hotelData?.pricingDetails;
                            if (!pricingDetails) return null;

                            const lines = [];

                            // Normal nights - use original hotel prices before discount
                            if (pricingDetails.normalNights > 0) {
                              const originalNormalPrice =
                                selectedBookingDetails.hotelData?.roomPrices
                                  ?.double ||
                                selectedBookingDetails.hotelData?.roomPrices
                                  ?.triple ||
                                selectedBookingDetails.hotelData?.roomPrices
                                  ?.quadruple ||
                                pricingDetails.normalPricePerNight;

                              lines.push(
                                <div
                                  key="normal"
                                  className="flex justify-between"
                                >
                                  <span>
                                    ليالي عادية ({pricingDetails.normalNights}{" "}
                                    ليلة):
                                  </span>
                                  <span className="font-semibold">
                                    {pricingDetails.normalNights} ×{" "}
                                    {Math.round(originalNormalPrice)} ={" "}
                                    {Math.round(
                                      pricingDetails.normalNights *
                                        originalNormalPrice
                                    )}{" "}
                                    ر.س
                                  </span>
                                </div>
                              );
                            }

                            // Weekend nights - use original weekend prices before discount
                            if (pricingDetails.weekendNights > 0) {
                              const originalWeekendPrice =
                                selectedBookingDetails.hotelData?.weekendPrices
                                  ?.double ||
                                selectedBookingDetails.hotelData?.weekendPrices
                                  ?.triple ||
                                selectedBookingDetails.hotelData?.weekendPrices
                                  ?.quadruple ||
                                pricingDetails.weekendPricePerNight;

                              lines.push(
                                <div
                                  key="weekend"
                                  className="flex justify-between"
                                >
                                  <span>
                                    ليالي نهاية الأسبوع (
                                    {pricingDetails.weekendNights} ليلة):
                                  </span>
                                  <span className="font-semibold">
                                    {pricingDetails.weekendNights} ×{" "}
                                    {Math.round(originalWeekendPrice)} ={" "}
                                    {Math.round(
                                      pricingDetails.weekendNights *
                                        originalWeekendPrice
                                    )}{" "}
                                    ر.س
                                  </span>
                                </div>
                              );
                            }

                            // Selected options
                            if (
                              selectedBookingDetails.selectedOptions &&
                              selectedBookingDetails.selectedOptions.length > 0
                            ) {
                              const optionsTotal =
                                selectedBookingDetails.selectedOptions.reduce(
                                  (sum, opt) => sum + (Number(opt.price) || 0),
                                  0
                                );
                              lines.push(
                                <div
                                  key="options"
                                  className="flex justify-between"
                                >
                                  <span>الخيارات الإضافية:</span>
                                  <span className="font-semibold">
                                    {optionsTotal} ر.س
                                  </span>
                                </div>
                              );
                            }

                            // Calculate subtotal before discount using original prices
                            const originalNormalPrice =
                              selectedBookingDetails.hotelData?.roomPrices
                                ?.double ||
                              selectedBookingDetails.hotelData?.roomPrices
                                ?.triple ||
                              selectedBookingDetails.hotelData?.roomPrices
                                ?.quadruple ||
                              pricingDetails.normalPricePerNight;

                            const originalWeekendPrice =
                              selectedBookingDetails.hotelData?.weekendPrices
                                ?.double ||
                              selectedBookingDetails.hotelData?.weekendPrices
                                ?.triple ||
                              selectedBookingDetails.hotelData?.weekendPrices
                                ?.quadruple ||
                              pricingDetails.weekendPricePerNight;

                            const subtotal =
                              pricingDetails.normalNights *
                                originalNormalPrice +
                              pricingDetails.weekendNights *
                                originalWeekendPrice +
                              (selectedBookingDetails.selectedOptions
                                ? selectedBookingDetails.selectedOptions.reduce(
                                    (sum, opt) =>
                                      sum + (Number(opt.price) || 0),
                                    0
                                  )
                                : 0);

                            // Always show subtotal
                            lines.push(
                              <div
                                key="subtotal"
                                className="flex justify-between border-t pt-2"
                              >
                                <span>المجموع الفرعي:</span>
                                <span className="font-semibold">
                                  {Math.round(subtotal)} ر.س
                                </span>
                              </div>
                            );

                            // Show discount if applied
                            if (selectedBookingDetails.discountInfo) {
                              const discountAmount =
                                subtotal - selectedBookingDetails.totalPrice;
                              const discountPercentage =
                                selectedBookingDetails.discountInfo.type ===
                                "percent"
                                  ? selectedBookingDetails.discountInfo.value
                                  : Math.round(
                                      (discountAmount / subtotal) * 100
                                    );

                              lines.push(
                                <div
                                  key="discount"
                                  className="flex justify-between text-green-600"
                                >
                                  <span>الخصم ({discountPercentage}%):</span>
                                  <span className="font-semibold">
                                    -{Math.round(discountAmount)} ر.س
                                  </span>
                                </div>
                              );
                            }

                            return lines;
                          })()}
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="font-semibold">البنك المحدد:</span>
                      <p>
                        {selectedBookingDetails.selectedBank === "egyptian"
                          ? "مصري"
                          : "سعودي"}
                      </p>
                    </div>
                    {selectedBookingDetails.discountInfo && (
                      <div>
                        <span className="font-semibold">معلومات الخصم:</span>
                        <p className="text-green-600">
                          {selectedBookingDetails.discountInfo.type ===
                          "percent"
                            ? `خصم ${selectedBookingDetails.discountInfo.value}%`
                            : `خصم ${selectedBookingDetails.discountInfo.value} ريال`}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    حالة الطلب
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">حالة الطلب:</span>
                      <div className="mt-1">
                        <span
                          className={`inline-block px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                            selectedBookingDetails.orderStatus === "completed"
                              ? "bg-green-100 text-green-800"
                              : selectedBookingDetails.orderStatus === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : selectedBookingDetails.orderStatus === "ready"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {orderStatuses.find(
                            (s) =>
                              s.value === selectedBookingDetails.orderStatus
                          )?.label || selectedBookingDetails.orderStatus}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold">حالة الدفع:</span>
                      <div className="mt-1">
                        <span
                          className={`inline-block px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                            selectedBookingDetails.paymentStatus === "paid"
                              ? "bg-green-100 text-green-800"
                              : selectedBookingDetails.paymentStatus ===
                                "unpaid"
                              ? "bg-red-100 text-red-800"
                              : selectedBookingDetails.paymentStatus ===
                                "pending_review"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {paymentStatuses.find(
                            (s) =>
                              s.value === selectedBookingDetails.paymentStatus
                          )?.label || selectedBookingDetails.paymentStatus}
                        </span>
                      </div>
                    </div>
                    {selectedBookingDetails.updatedAt && (
                      <div>
                        <span className="font-semibold">آخر تحديث:</span>
                        <p>
                          {new Date(
                            selectedBookingDetails.updatedAt
                          ).toLocaleString("ar-SA")}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Receipt Image */}
                {selectedBookingDetails.receiptImage ||
                selectedBookingDetails.receiptImageUrl ? (
                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                      صورة الإيصال
                    </h3>
                    <div className="space-y-3">
                      <img
                        src={
                          selectedBookingDetails.receiptImage ||
                          selectedBookingDetails.receiptImageUrl
                        }
                        alt="إيصال"
                        className="w-full max-w-md h-auto rounded-lg cursor-pointer"
                        onClick={() =>
                          window.open(
                            selectedBookingDetails.receiptImage ||
                              selectedBookingDetails.receiptImageUrl,
                            "_blank"
                          )
                        }
                      />
                      <a
                        href={
                          selectedBookingDetails.receiptImage ||
                          selectedBookingDetails.receiptImageUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm cursor-pointer"
                      >
                        عرض الصورة في نافذة جديدة
                      </a>
                    </div>
                  </div>
                ) : null}

                {/* Selected Options */}
                {selectedBookingDetails.selectedOptions &&
                  selectedBookingDetails.selectedOptions.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                        الخيارات المحددة
                      </h3>
                      <div className="space-y-2">
                        {selectedBookingDetails.selectedOptions.map(
                          (option, index) => (
                            <div
                              key={index}
                              className="flex justify-between items-center p-2 bg-gray-50 rounded"
                            >
                              <span>{option.label || option.name}</span>
                              <span className="font-semibold">
                                {option.price} ر.س
                              </span>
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

export default AdminHotelPayments;
