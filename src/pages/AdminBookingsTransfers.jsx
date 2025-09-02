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
} from "firebase/firestore";
import { db } from "../firebase/config";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import {
  getPhoneNumber,
  getCustomerName,
  getCustomerEmail,
  formatPhoneNumber,
} from "../utils/userProfileUtils";

const AdminBookingsTransfers = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { currentUser } = useAuth();

  const paymentMethods = [
    { value: "bank", label: "تحويل بنكي" },
    { value: "stc", label: "STC Pay" },
    { value: "apple", label: "Apple Pay" },
    { value: "visa", label: "Visa/Mastercard" },
  ];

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
    fetchBookings();
  }, [currentUser, navigate]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError(""); // Clear any previous errors
      const bookingsQuery = query(collection(db, "bookings"));
      const bookingsSnapshot = await getDocs(bookingsQuery);
      const bookingsData = bookingsSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          tempOrderStatus: undefined, // Reset temporary statuses
          tempPaymentStatus: undefined,
        }))
        .filter((booking) => {
          // Only show Umrah trip bookings where user has submitted receipt and completed required fields
          return (
            booking.productType === "trip" && // Only Umrah trips
            booking.receiptImage && // Has uploaded receipt image
            booking.customerName && // Has customer name
            booking.productName && // Has product name
            booking.totalPrice
          ); // Has total price
        })
        .sort((a, b) => {
          // Sort by newest first
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

      console.log("Fetched Umrah trip bookings:", bookingsData);
      if (bookingsData.length === 0) {
        console.log("No completed Umrah trip bookings found in the collection");
      }
      setBookings(bookingsData);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (bookingId, newStatus, type) => {
    try {
      console.log("Updating status:", { bookingId, newStatus, type }); // Add logging

      const bookingRef = doc(db, "bookings", bookingId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current booking data
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) {
        console.error("Booking not found:", bookingId);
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

      console.log("Updating with data:", updateData); // Add logging

      // Update Firestore
      await updateDoc(bookingRef, updateData);

      // Update local state and clear temporary status
      setBookings((prevBookings) => {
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
          "Updated booking state:",
          updatedBookings.find((b) => b.id === bookingId)
        ); // Add logging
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
      await fetchBookings();
    } catch (err) {
      console.error("Error updating status:", err);
      setError("حدث خطأ في تحديث الحالة");
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
      try {
        const bookingRef = doc(db, "bookings", bookingId);
        await deleteDoc(bookingRef);

        // Update local state
        setBookings((prevBookings) =>
          prevBookings.filter((booking) => booking.id !== bookingId)
        );
      } catch (err) {
        console.error("Error deleting booking:", err);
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
        <h1 className="text-2xl font-bold mb-6 text-[hsl(173,100%,25%)]">
          حجوزات رحلات العمرة والتحويلات
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الطلبات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {bookings.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المدفوعة</h3>
            <p className="text-2xl font-bold text-green-600">
              {bookings.filter((b) => b.paymentStatus === "paid").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {bookings.filter((b) => b.orderStatus === "pending").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المكتملة</h3>
            <p className="text-2xl font-bold text-blue-600">
              {bookings.filter((b) => b.orderStatus === "completed").length}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg overflow-hidden ">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm">
                  <th className="py-3 px-4 text-right">اسم العميل</th>
                  <th className="py-3 px-4 text-right">رقم الهاتف</th>
                  <th className="py-3 px-4 text-right">المنتج</th>
                  <th className="py-3 px-4 text-right">تاريخ الطلب</th>
                  {/* <th className="py-3 px-4 text-right">الدفع</th> */}
                  <th className="py-3 px-4 text-right">السعر</th>
                  <th className="py-3 px-4 text-right">صورة الإيصال</th>
                  <th className="py-3 px-4 text-right">حالة الطلب</th>
                  <th className="py-3 px-4 text-right">حالة الدفع</th>
                  <th className="py-3 px-4 text-right">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bookings.map((booking) => (
                  <motion.tr
                    key={booking.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-gray-50"
                  >
                    <td className="py-3 px-4 relative group text-sm">
                      <div className="flex items-center">
                        <span>{getCustomerName(booking) || "غير محدد"}</span>
                        <div className="cursor-help">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5 text-gray-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <div className="absolute hidden group-hover:block bg-black text-white text-sm p-2 rounded shadow-lg w-64 z-50 -mt-2 right-0">
                            <p>
                              البريد: {getCustomerEmail(booking) || "غير محدد"}
                            </p>
                            <p>
                              الهاتف:{" "}
                              {formatPhoneNumber(getPhoneNumber(booking)) ||
                                "غير محدد"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {booking.customerPhone && booking.customerPhone !== "-"
                        ? formatPhoneNumber(booking.customerPhone)
                        : formatPhoneNumber(getPhoneNumber(booking))}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {booking.productName || "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {booking.createdAt
                        ? new Date(booking.createdAt).toLocaleDateString(
                            "ar-EG-u-ca-gregory",
                            {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            }
                          )
                        : "غير محدد"}
                    </td>
                    <td className="py-3 px-4 font-bold text-sm text-[hsl(173,100%,25%)]">
                      {booking.selectedBank === "egyptian"
                        ? `${(booking.totalPrice * 13.5).toLocaleString(
                            "ar-EG"
                          )} جنيه`
                        : `${booking.totalPrice || 0} ر.س`}
                    </td>
                    <td className="py-3 px-4 text-sm min-w-[150px]">
                      {booking.receiptImage ? (
                        <div className="flex flex-col items-center">
                          <img
                            src={booking.receiptImage}
                            alt="إيصال"
                            className="w-20 h-20 object-cover rounded-lg mb-1 cursor-pointer"
                            onClick={() =>
                              window.open(booking.receiptImage, "_blank")
                            }
                          />
                          <a
                            href={booking.receiptImage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            عرض الصورة
                          </a>
                        </div>
                      ) : (
                        <span className="text-gray-400">لا يوجد إيصال</span>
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
                              "Selected new order status:",
                              newStatus
                            );
                            setBookings((prevBookings) =>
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
                                    `هل أنت متأكد من تغيير حالة الطلب إلى ${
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
                    <td className="py-2 text-sm min-w-[130px]">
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
                              "Selected new payment status:",
                              newStatus
                            );
                            setBookings((prevBookings) =>
                              prevBookings.map((b) =>
                                b.id === booking.id
                                  ? { ...b, tempPaymentStatus: newStatus }
                                  : b
                              )
                            );
                          }}
                          className="w-full py-2 px-4 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 "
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
                                          s.value === booking.tempPaymentStatus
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
                      <button
                        onClick={() => handleDeleteBooking(booking.id)}
                        className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-lg transition-colors"
                      >
                        حذف
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminBookingsTransfers;
