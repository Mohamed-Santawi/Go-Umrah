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

const AdminHotelPayments = () => {
  const [hotelBookings, setHotelBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exchangeRate, setExchangeRate] = useState("");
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
          console.log("Exchange rate updated from Firestore:", rate);
          setExchangeRate(rate);
        } else {
          // If no settings document exists, create it with default rate
          setDoc(settingsRef, {
            rate: 13.5,
            updatedAt: new Date().toISOString(),
          })
            .then(() => {
              console.log("Created default exchange rate settings");
            })
            .catch((err) => {
              console.error("Error creating default exchange rate:", err);
            });
        }
      },
      (error) => {
        console.error("Error listening to exchange rate changes:", error);
      }
    );

    // Cleanup listener on component unmount
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!hotelBookings) return;
    try {
      console.log(
        "[AdminHotelPayments] Date debug:",
        hotelBookings.map((b) => ({
          id: b.id,
          checkInDate: b.checkInDate,
          checkOutDate: b.checkOutDate,
          hotelDataCheckIn: b.hotelData?.checkIn,
          hotelDataCheckOut: b.hotelData?.checkOut,
          createdAt: b.createdAt,
          pricingDetails: b.pricingDetails,
        }))
      );
    } catch (e) {
      console.warn("[AdminHotelPayments] Date debug failed", e);
    }
  }, [hotelBookings]);

  const orderStatuses = [
    { value: "pending", label: "جاري التجهيز" },
    { value: "ready", label: "جاهز" },
    { value: "completed", label: "مكتمل" },
    { value: "cancelled", label: "ملغي" },
  ];

  const paymentStatuses = [
    { value: "paid", label: "مدفوع" },
    { value: "unpaid", label: "غير مدفوع" },
    { value: "pending_review", label: "جاري مراجعة الحوالة" },
  ];

  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser || currentUser.email !== "taw3iaaa@gmail.com") {
      navigate("/admin/login");
      return;
    }
    fetchHotelBookings();
  }, [currentUser, navigate]);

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

      setHotelBookings(bookingsData);
    } catch (err) {
      console.error("Error fetching hotel bookings:", err);
      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (bookingId, newStatus, type) => {
    try {
      console.log("Updating hotel booking status:", {
        bookingId,
        newStatus,
        type,
      });

      const bookingRef = doc(db, "bookings", bookingId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current booking data
      const booking = hotelBookings.find((b) => b.id === bookingId);
      if (!booking) {
        console.error("Hotel booking not found:", bookingId);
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

      console.log("Updating hotel booking with data:", updateData);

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
        console.log(
          "Updated hotel booking state:",
          updatedBookings.find((b) => b.id === bookingId)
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
      console.error("Error updating hotel booking status:", err);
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
        console.error("Error deleting hotel booking:", err);
        setError("حدث خطأ في حذف الطلب");
      }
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
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-6">
          مدفوعات الفنادق
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الحجوزات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {hotelBookings.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الحجوزات المدفوعة</h3>
            <p className="text-2xl font-bold text-green-600">
              {hotelBookings.filter((b) => b.paymentStatus === "paid").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {hotelBookings.filter((b) => b.orderStatus === "pending").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الحجوزات المكتملة</h3>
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
                    اسم العميل
                  </th>
                  <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                    رقم الهاتف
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
                        {getCustomerName(booking)}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {formatPhoneNumber(getPhoneNumber(booking))}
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
                              <strong>خصم:</strong> {booking.discountInfo}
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
                              console.log(
                                "Selected new hotel order status:",
                                newStatus
                              );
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
                              booking.tempPaymentStatus ||
                              booking.paymentStatus ||
                              "unpaid"
                            }
                            onChange={(e) => {
                              const newStatus = e.target.value;
                              console.log(
                                "Selected new hotel payment status:",
                                newStatus
                              );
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
                              booking.paymentStatus && (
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
                            <strong>الدخول:</strong> {booking.checkInDate ? new Date(booking.checkInDate).toLocaleDateString("en-GB") : "-"}
                          </div>
                          <div>
                            <strong>المغادرة:</strong> {booking.checkOutDate ? new Date(booking.checkOutDate).toLocaleDateString("en-GB") : "-"}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm">
                        <button
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-lg transition-colors"
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminHotelPayments;
