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
  getCustomerEmail,
  formatPhoneNumber,
} from "../utils/userProfileUtils";
import { FaEye, FaTrash } from "react-icons/fa";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";
import { generateOrderId, calculateCreationOrder } from "../utils/orderUtils";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useLocation } from "react-router-dom";

const AdminTransportationPayments = () => {
  const [transportationOrders, setTransportationOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [_exchangeRate, setExchangeRate] = useState(13.5);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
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
    { value: "confirmed", label: "جاهز" },
    { value: "completed", label: "مكتمل" },
    { value: "cancelled", label: "ملغي" },
  ];

  const paymentStatuses = [
    { value: "paid", label: "مدفوع" },
    { value: "unpaid", label: "غير مدفوع" },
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
      fetchTransportationOrders();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchTransportationOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const ordersQuery = query(collection(db, "transportationBookings"));
      const ordersSnapshot = await getDocs(ordersQuery);
      const ordersData = ordersSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          tempOrderStatus: undefined,
          tempPaymentStatus: undefined,
        }))
        .filter((order) => {
          // Show all transportation bookings
          return order.name && order.serviceType;
        })
        .sort((a, b) => {
          // Sort by newest first
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

      // Calculate creation order and generate order IDs
      // Transportation orders are in transportationBookings collection
      const allTransportationOrders = ordersData;
      const ordersWithOrderId = ordersData.map((order) => {
        const creationOrder = calculateCreationOrder(order.id, allTransportationOrders);
        const orderId = generateOrderId(
          {
            ...order,
            productType: "transportation",
          },
          creationOrder
        );
        return {
          ...order,
          creationOrder,
          orderId,
        };
      });

      if (ordersWithOrderId.length === 0) {

      }
      setTransportationOrders(ordersWithOrderId);
    } catch (err) {

      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus, type) => {
    try {

      const orderRef = doc(db, "transportationBookings", orderId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current order data
      const order = transportationOrders.find((o) => o.id === orderId);
      if (!order) {

        return;
      }

      // Prepare the update object
      const updateData = {
        [updateField]: newStatus,
        updatedAt: new Date().toISOString(),
        lastStatusUpdate: new Date().toISOString(),
        lastStatusUpdateType: type,
        previousStatus: order[updateField],
      };

      // If marking as paid, ensure we clear the pending_review status
      if (type === "payment" && newStatus === "paid") {
        updateData.paymentStatus = "paid";
        updateData.orderStatus = "confirmed";
      }

      // Update Firestore
      await updateDoc(orderRef, updateData);

      // Update local state and clear temporary status
      setTransportationOrders((prevOrders) => {
        const updatedOrders = prevOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                [updateField]: newStatus,
                [`temp${type === "order" ? "Order" : "Payment"}Status`]:
                  undefined,
              }
            : o
        );
        return updatedOrders;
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
      await fetchTransportationOrders();
    } catch (err) {

      setError("حدث خطأ في تحديث الحالة");
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
      try {
        const orderRef = doc(db, "transportationBookings", orderId);
        await deleteDoc(orderRef);

        // Update local state
        setTransportationOrders((prevOrders) =>
          prevOrders.filter((order) => order.id !== orderId)
        );
      } catch (err) {

        setError("حدث خطأ في حذف الطلب");
      }
    }
  };

  const handleViewDetails = (order) => {
    setSelectedOrderDetails(order);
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
        <h1 className="text-2xl font-bold mb-6 text-[hsl(173,100%,25%)]">
          طلبات النقل البري
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الطلبات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {transportationOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">طلبات اليوم</h3>
            <p className="text-2xl font-bold text-green-600">
              {
                transportationOrders.filter((o) => {
                  if (!o.createdAt) return false;
                  const today = new Date();
                  const orderDate = new Date(o.createdAt.seconds * 1000);
                  return orderDate.toDateString() === today.toDateString();
                }).length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {
                transportationOrders.filter((o) => o.orderStatus === "pending")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المؤكدة</h3>
            <p className="text-2xl font-bold text-blue-600">
              {
                transportationOrders.filter(
                  (o) => o.orderStatus === "confirmed"
                ).length
              }
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Desktop Table View */}
        <div className="hidden lg:block bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm">
                  <th className="py-3 px-2 text-right">رقم الطلب</th>
                  <th className="py-3 px-2 text-right">اسم العميل</th>
                  <th className="py-3 px-2 text-right">رقم الهاتف</th>
                  <th className="py-3 px-2 text-right">معلومات الاتصال</th>
                  <th className="py-3 px-2 text-right">تفاصيل الخدمة</th>
                  <th className="py-3 px-2 text-right">التواريخ</th>
                  <th className="py-3 px-2 text-right">الوجهات</th>
                  <th className="py-3 px-2 text-right">صورة الإيصال</th>
                  <th className="py-3 px-2 text-right">التاريخ</th>
                  <th className="py-3 px-2 text-right">حالة الطلب</th>
                  <th className="py-3 px-2 text-right">حالة الدفع</th>
                  <th className="py-3 px-2 text-right">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transportationOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="py-3 px-2 text-sm">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {order.orderId || "غير محدد"}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-sm">
                      {getCustomerName(order)}
                    </td>
                    <td className="py-3 px-2 text-sm">
                      {formatPhoneNumber(getPhoneNumber(order)).replace(
                        /\s+/g,
                        ""
                      )}
                    </td>
                    <td className="py-3 px-2 text-xs">
                      <div className="space-y-1">
                        <div>{getCustomerEmail(order)}</div>
                        <div className="text-gray-500">
                          {formatPhoneNumber(getPhoneNumber(order)).replace(
                            /\s+/g,
                            ""
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-xs">
                      <div className="space-y-1">
                        <div>
                          <strong>الخدمة:</strong>{" "}
                          {order.serviceType || "غير محدد"}
                        </div>
                        <div>
                          <strong>المركبة:</strong>{" "}
                          {order.vehicleType || "غير محدد"}
                        </div>
                        <div>
                          <strong>الركاب:</strong>{" "}
                          {order.passengers || "غير محدد"}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-xs">
                      <div className="space-y-1">
                        <div>
                          <strong>التاريخ:</strong>{" "}
                          {order.pickupDate || "غير محدد"}
                        </div>
                        <div>
                          <strong>الوقت:</strong>{" "}
                          {order.pickupTime || "غير محدد"}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-xs">
                      <div className="space-y-1">
                        <div>
                          <strong>من:</strong> {order.from || "غير محدد"}
                        </div>
                        <div>
                          <strong>إلى:</strong> {order.to || "غير محدد"}
                        </div>
                        {order.notes && (
                          <div className="text-gray-500 text-xs">
                            <strong>ملاحظات:</strong>{" "}
                            {order.notes.length > 30
                              ? order.notes.slice(0, 30) + "..."
                              : order.notes}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-xs">
                      {order.receiptImageUrl ? (
                        <div className="flex flex-col items-center">
                          <img
                            src={order.receiptImageUrl}
                            alt="إيصال"
                            className="w-16 h-16 object-cover rounded-lg mb-1 cursor-pointer"
                            onClick={() =>
                              window.open(order.receiptImageUrl, "_blank")
                            }
                          />
                          <a
                            href={order.receiptImageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            عرض
                          </a>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">لا يوجد</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-xs">
                      {(() => {
                        const { date, time } = formatGregorianDateTime(
                          order.createdAt || order.updatedAt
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
                    <td className="py-3 px-2 text-base min-w-[100px]">
                      <div className="flex flex-col gap-1">
                        <select
                          value={
                            order.tempOrderStatus ||
                            order.orderStatus ||
                            "pending"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;
                            setTransportationOrders((prevOrders) =>
                              prevOrders.map((o) =>
                                o.id === order.id
                                  ? { ...o, tempOrderStatus: newStatus }
                                  : o
                              )
                            );
                          }}
                          className="w-full py-1 px-2 text-sm border-gray-300 rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[hsl(173,100%,25%)]"
                        >
                          {orderStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {order.tempOrderStatus !== undefined &&
                          order.tempOrderStatus !== order.orderStatus && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `هل أنت متأكد من تغيير حالة الطلب إلى ${
                                      orderStatuses.find(
                                        (s) => s.value === order.tempOrderStatus
                                      )?.label
                                    }؟`
                                  )
                                ) {
                                  handleStatusChange(
                                    order.id,
                                    order.tempOrderStatus,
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
                    <td className="py-3 px-2 text-xs min-w-[110px]">
                      <div className="flex flex-col gap-1">
                        <select
                          value={
                            order.tempPaymentStatus ||
                            order.paymentStatus ||
                            "unpaid"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;
                            setTransportationOrders((prevOrders) =>
                              prevOrders.map((o) =>
                                o.id === order.id
                                  ? { ...o, tempPaymentStatus: newStatus }
                                  : o
                              )
                            );
                          }}
                          className="w-full py-1 px-2 text-sm border-gray-300 rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[hsl(173,100%,25%)]"
                        >
                          {paymentStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {order.tempPaymentStatus !== undefined &&
                          order.tempPaymentStatus !== order.paymentStatus && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `هل أنت متأكد من تغيير حالة الدفع إلى ${
                                      paymentStatuses.find(
                                        (s) =>
                                          s.value === order.tempPaymentStatus
                                      )?.label
                                    }؟`
                                  )
                                ) {
                                  handleStatusChange(
                                    order.id,
                                    order.tempPaymentStatus,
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
                    <td className="py-3 px-2 text-xs">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <button
                          onClick={() => handleViewDetails(order)}
                          className="text-blue-600 cursor-pointer hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                          title="عرض تفاصيل الطلب"
                        >
                          <FaEye />
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order.id)}
                          className="text-red-600 cursor-pointer hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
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
        </div>

        {/* Mobile/Tablet Card View */}
        <div className="lg:hidden space-y-4">
          {transportationOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg shadow-lg p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="text-sm font-mono text-gray-500">
                  #{order.id.slice(-8)}
                </div>
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <button
                    onClick={() => handleViewDetails(order)}
                    className="text-blue-600 cursor-pointer hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                    title="عرض تفاصيل الطلب"
                  >
                    <FaEye />
                  </button>
                  <button
                    onClick={() => handleDeleteOrder(order.id)}
                    className="text-red-600 cursor-pointer hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                    title="حذف الطلب"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <strong>اسم العميل:</strong> {getCustomerName(order)}
                </div>
                <div>
                  <strong>البريد الإلكتروني:</strong> {getCustomerEmail(order)}
                </div>
                <div>
                  <strong>رقم الهاتف:</strong>{" "}
                  {formatPhoneNumber(getPhoneNumber(order)).replace(/\s+/g, "")}
                </div>
                <div>
                  <strong>نوع الخدمة:</strong> {order.serviceType || "غير محدد"}
                </div>
                <div>
                  <strong>نوع المركبة:</strong>{" "}
                  {order.vehicleType || "غير محدد"}
                </div>
                <div>
                  <strong>عدد الركاب:</strong> {order.passengers || "غير محدد"}
                </div>
                <div>
                  <strong>تاريخ الرحلة:</strong>{" "}
                  {order.pickupDate || "غير محدد"}
                </div>
                <div>
                  <strong>وقت الرحلة:</strong> {order.pickupTime || "غير محدد"}
                </div>
                <div>
                  <strong>من:</strong> {order.from || "غير محدد"}
                </div>
                <div>
                  <strong>إلى:</strong> {order.to || "غير محدد"}
                </div>
                <div>
                  <strong>التاريخ:</strong>{" "}
                  {(() => {
                    const { combined } = formatGregorianDateTime(
                      order.createdAt || order.updatedAt
                    );
                    return combined;
                  })()}
                </div>
                {order.receiptImageUrl && (
                  <div>
                    <strong>صورة الإيصال:</strong>{" "}
                    <a
                      href={order.receiptImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800"
                    >
                      عرض الإيصال
                    </a>
                  </div>
                )}
                {order.notes && (
                  <div className="md:col-span-2">
                    <strong>ملاحظات:</strong> {order.notes}
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    حالة الطلب
                  </label>
                  <select
                    value={
                      order.tempOrderStatus || order.orderStatus || "pending"
                    }
                    onChange={(e) => {
                      const newStatus = e.target.value;
                      setTransportationOrders((prevOrders) =>
                        prevOrders.map((o) =>
                          o.id === order.id
                            ? { ...o, tempOrderStatus: newStatus }
                            : o
                        )
                      );
                    }}
                    className="w-full py-2 px-3 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)]"
                  >
                    {orderStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                  {order.tempOrderStatus !== undefined &&
                    order.tempOrderStatus !== order.orderStatus && (
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `هل أنت متأكد من تغيير حالة الطلب إلى ${
                                orderStatuses.find(
                                  (s) => s.value === order.tempOrderStatus
                                )?.label
                              }؟`
                            )
                          ) {
                            handleStatusChange(
                              order.id,
                              order.tempOrderStatus,
                              "order"
                            );
                          }
                        }}
                        className="w-full mt-1 cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                      >
                        تأكيد
                      </button>
                    )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    حالة الدفع
                  </label>
                  <select
                    value={
                      order.tempPaymentStatus || order.paymentStatus || "unpaid"
                    }
                    onChange={(e) => {
                      const newStatus = e.target.value;
                      setTransportationOrders((prevOrders) =>
                        prevOrders.map((o) =>
                          o.id === order.id
                            ? { ...o, tempPaymentStatus: newStatus }
                            : o
                        )
                      );
                    }}
                    className="w-full py-2 px-3 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)]"
                  >
                    {paymentStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                  {order.tempPaymentStatus !== undefined &&
                    order.tempPaymentStatus !== order.paymentStatus && (
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `هل أنت متأكد من تغيير حالة الدفع إلى ${
                                paymentStatuses.find(
                                  (s) => s.value === order.tempPaymentStatus
                                )?.label
                              }؟`
                            )
                          ) {
                            handleStatusChange(
                              order.id,
                              order.tempPaymentStatus,
                              "payment"
                            );
                          }
                        }}
                        className="w-full mt-1 cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                      >
                        تأكيد
                      </button>
                    )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Transportation Order Details Modal */}
        {showDetailsModal && selectedOrderDetails && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-[hsl(173,100%,25%)]">
                  تفاصيل طلب النقل البري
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
                      <p>{getCustomerName(selectedOrderDetails)}</p>
                    </div>
                    <div>
                      <span className="font-semibold">رقم الهاتف:</span>
                      <p>
                        {formatPhoneNumber(
                          getPhoneNumber(selectedOrderDetails)
                        ).replace(/\s+/g, "")}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">البريد الإلكتروني:</span>
                      <p>{getCustomerEmail(selectedOrderDetails)}</p>
                    </div>
                  </div>
                </div>

                {/* Service Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    معلومات الخدمة
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">نوع الخدمة:</span>
                      <p>{selectedOrderDetails.serviceType || "غير محدد"}</p>
                    </div>
                    <div>
                      <span className="font-semibold">نوع المركبة:</span>
                      <p>{selectedOrderDetails.vehicleType || "غير محدد"}</p>
                    </div>
                    <div>
                      <span className="font-semibold">عدد الركاب:</span>
                      <p>{selectedOrderDetails.passengers || "غير محدد"}</p>
                    </div>
                  </div>
                </div>

                {/* Trip Details */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    تفاصيل الرحلة
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">من:</span>
                      <p>{selectedOrderDetails.from || "غير محدد"}</p>
                    </div>
                    <div>
                      <span className="font-semibold">إلى:</span>
                      <p>{selectedOrderDetails.to || "غير محدد"}</p>
                    </div>
                    <div>
                      <span className="font-semibold">تاريخ الرحلة:</span>
                      <p>{selectedOrderDetails.pickupDate || "غير محدد"}</p>
                    </div>
                    <div>
                      <span className="font-semibold">وقت الرحلة:</span>
                      <p>{selectedOrderDetails.pickupTime || "غير محدد"}</p>
                    </div>
                  </div>
                </div>

                {/* Order Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    معلومات الطلب
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">رقم الطلب:</span>
                      <p className="font-mono text-sm">
                        #{selectedOrderDetails.id.slice(-8)}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">التاريخ:</span>
                      <p>
                        {(() => {
                          const { combined } = formatGregorianDateTime(
                            selectedOrderDetails.createdAt ||
                              selectedOrderDetails.updatedAt
                          );
                          return combined;
                        })()}
                      </p>
                    </div>
                    {selectedOrderDetails.notes && (
                      <div>
                        <span className="font-semibold">ملاحظات:</span>
                        <p className="text-gray-700">
                          {selectedOrderDetails.notes}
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
                            selectedOrderDetails.orderStatus === "completed"
                              ? "bg-green-100 text-green-800"
                              : selectedOrderDetails.orderStatus === "confirmed"
                              ? "bg-blue-100 text-blue-800"
                              : selectedOrderDetails.orderStatus === "cancelled"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {orderStatuses.find(
                            (s) => s.value === selectedOrderDetails.orderStatus
                          )?.label || selectedOrderDetails.orderStatus}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold">حالة الدفع:</span>
                      <div className="mt-1">
                        <span
                          className={`inline-block px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                            selectedOrderDetails.paymentStatus === "paid"
                              ? "bg-green-100 text-green-800"
                              : selectedOrderDetails.paymentStatus === "unpaid"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {paymentStatuses.find(
                            (s) =>
                              s.value === selectedOrderDetails.paymentStatus
                          )?.label || selectedOrderDetails.paymentStatus}
                        </span>
                      </div>
                    </div>
                    {selectedOrderDetails.updatedAt && (
                      <div>
                        <span className="font-semibold">آخر تحديث:</span>
                        <p>
                          {new Date(
                            selectedOrderDetails.updatedAt
                          ).toLocaleString("ar-SA")}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Receipt Image */}
                {selectedOrderDetails.receiptImageUrl && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                      صورة الإيصال
                    </h3>
                    <div className="space-y-3">
                      <img
                        src={selectedOrderDetails.receiptImageUrl}
                        alt="إيصال"
                        className="w-full max-w-md h-auto rounded-lg cursor-pointer"
                        onClick={() =>
                          window.open(
                            selectedOrderDetails.receiptImageUrl,
                            "_blank"
                          )
                        }
                      />
                      <a
                        href={selectedOrderDetails.receiptImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm cursor-pointer"
                      >
                        عرض الصورة في نافذة جديدة
                      </a>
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

export default AdminTransportationPayments;
