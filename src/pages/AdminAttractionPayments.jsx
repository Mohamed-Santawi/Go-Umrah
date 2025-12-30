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
import { formatGregorianDateTime } from "../utils/dateTimeUtils";
import { generateOrderId, calculateCreationOrder } from "../utils/orderUtils";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useLocation } from "react-router-dom";

const AdminAttractionPayments = () => {
  const [attractionOrders, setAttractionOrders] = useState([]);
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
    { value: "pending", label: "جاري التجهيز" },
    { value: "confirmed", label: "مؤكد" },
    { value: "completed", label: "مكتمل" },
    { value: "cancelled", label: "ملغي" },
  ];

  const paymentStatuses = [
    { value: "paid", label: "مدفوع" },
    { value: "unpaid", label: "غير مدفوع" },
    { value: "pending_review", label: "جاري مراجعة الحوالة" },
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
      fetchAttractionOrders();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchAttractionOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const ordersQuery = query(collection(db, "bookings"));
      const ordersSnapshot = await getDocs(ordersQuery);
      const ordersData = ordersSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          tempOrderStatus: undefined,
          tempPaymentStatus: undefined,
        }))
        .filter((order) => {
          // Only show attraction orders with required fields
          return (
            order.productType === "attraction" &&
            order.productName &&
            order.customerName &&
            order.totalPrice
          );
        })
        .sort((a, b) => {
          // Sort by newest first
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

      // Calculate creation order and generate order IDs
      const allAttractionOrdersQuery = query(
        collection(db, "bookings"),
        where("productType", "==", "attraction")
      );
      const allAttractionOrdersSnapshot = await getDocs(allAttractionOrdersQuery);
      const allAttractionOrders = allAttractionOrdersSnapshot.docs.map((docSnapshot) => ({
        id: docSnapshot.id,
        ...docSnapshot.data(),
      }));

      const ordersWithOrderId = ordersData.map((order) => {
        const creationOrder = calculateCreationOrder(order.id, allAttractionOrders);
        const orderId = generateOrderId(order, creationOrder);
        return {
          ...order,
          creationOrder,
          orderId,
        };
      });

      if (ordersWithOrderId.length === 0) {

      }
      setAttractionOrders(ordersWithOrderId);
    } catch (err) {

      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus, type) => {
    try {

      const orderRef = doc(db, "bookings", orderId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current order data
      const order = attractionOrders.find((o) => o.id === orderId);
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
        updateData.orderStatus = "completed";
      }

      // If order status is being changed to "completed", ensure it's properly set
      if (type === "order" && newStatus === "completed") {
        updateData.orderStatus = "completed";
      }

      // Update Firestore
      await updateDoc(orderRef, updateData);

      // Update local state and clear temporary status
      setAttractionOrders((prevOrders) => {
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
      await fetchAttractionOrders();
    } catch (err) {

      setError("حدث خطأ في تحديث الحالة");
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
      try {
        const orderRef = doc(db, "bookings", orderId);
        await deleteDoc(orderRef);

        // Update local state
        setAttractionOrders((prevOrders) =>
          prevOrders.filter((order) => order.id !== orderId)
        );
      } catch (err) {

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
          مدفوعات الجولات السياحية
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الطلبات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {attractionOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المدفوعة</h3>
            <p className="text-2xl font-bold text-green-600">
              {
                attractionOrders.filter((o) => o.paymentStatus === "paid")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {
                attractionOrders.filter((o) => o.orderStatus === "pending")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المؤكدة</h3>
            <p className="text-2xl font-bold text-blue-600">
              {
                attractionOrders.filter((o) => o.orderStatus === "confirmed")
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
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm">
                  <th className="py-3 px-4 text-right">رقم الطلب</th>
                  <th className="py-3 px-4 text-right">اسم العميل</th>
                  <th className="py-3 px-4 text-right">رقم الهاتف</th>
                  <th className="py-3 px-4 text-right">تفاصيل الجولة</th>
                  <th className="py-3 px-4 text-right">موعد الجولة</th>
                  <th className="py-3 px-4 text-right">التاريخ</th>
                  <th className="py-3 px-4 text-right">السعر</th>
                  <th className="py-3 px-4 text-right">صورة الإيصال</th>
                  <th className="py-3 px-4 text-right">حالة الطلب</th>
                  <th className="py-3 px-4 text-right">حالة الدفع</th>
                  <th className="py-3 px-4 text-right">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attractionOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {order.orderId || "غير محدد"}
                      </span>
                    </td>
                    <td className="py-3 px-4 relative group text-sm">
                      <div className="flex items-center">
                        <span>{getCustomerName(order)}</span>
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
                            <p>البريد: {getCustomerEmail(order)}</p>
                            <p>
                              الهاتف: {formatPhoneNumber(getPhoneNumber(order))}
                            </p>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {formatPhoneNumber(getPhoneNumber(order))}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="space-y-1">
                        <div>
                          <strong>اسم الجولة:</strong> {order.productName}
                        </div>
                        {order.duration && (
                          <div>
                            <strong>المدة:</strong> {order.duration}
                          </div>
                        )}
                        {order.features && order.features.length > 0 && (
                          <div className="text-xs text-gray-600">
                            <strong>المميزات:</strong>
                            {order.features.map((feature, index) => {
                              const label =
                                typeof feature === "string"
                                  ? feature
                                  : feature?.text ?? "";
                              return <div key={index}>• {label}</div>;
                            })}
                          </div>
                        )}
                        {order.selectedOptions &&
                          order.selectedOptions.length > 0 && (
                            <div className="text-xs text-blue-600">
                              <strong>الخيارات المحددة:</strong>
                              {order.selectedOptions.map((option, index) => (
                                <div key={index}>
                                  • {option.label || option.name}:{" "}
                                  {option.price} ر.س
                                </div>
                              ))}
                            </div>
                          )}
                        {order.attractionName && (
                          <div className="text-xs text-gray-500">
                            <strong>اسم الجذب:</strong> {order.attractionName}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {order.tripDate || order.tripTime ? (
                        <div className="space-y-1">
                          {order.tripDate && (
                            <div>
                              <strong>تاريخ الجولة:</strong>{" "}
                              {new Date(order.tripDate).toLocaleDateString(
                                "en-GB"
                              )}
                            </div>
                          )}
                          {order.tripTime && (
                            <div>
                              <strong>وقت الجولة:</strong> {order.tripTime}
                            </div>
                          )}
                        </div>
                      ) : (
                        new Date(order.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm">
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
                    <td className="py-3 px-4 font-bold text-sm text-[hsl(173,100%,25%)]">
                      <div className="space-y-1">
                        <div>
                          {order.selectedBank === "egyptian"
                            ? `${(
                                order.totalPrice * exchangeRate
                              ).toLocaleString("ar-EG")} جنيه`
                            : `${order.totalPrice} ر.س`}
                        </div>
                        {order.originalPrice &&
                          order.originalPrice !== order.totalPrice && (
                            <div className="text-xs text-gray-500 line-through">
                              السعر الأصلي: {order.originalPrice} ر.س
                            </div>
                          )}
                        {order.basePrice && (
                          <div className="text-xs text-gray-500">
                            السعر الأساسي: {order.basePrice} ر.س
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm min-w-[150px]">
                      {order.receiptImage ? (
                        <div className="flex flex-col items-center">
                          <img
                            src={order.receiptImage}
                            alt="إيصال"
                            className="w-20 h-20 object-cover rounded-lg mb-1 cursor-pointer"
                            onClick={() =>
                              window.open(order.receiptImage, "_blank")
                            }
                          />
                          <a
                            href={order.receiptImage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            عرض الصورة
                          </a>
                        </div>
                      ) : order.receiptImageUrl ? (
                        <div className="flex flex-col items-center">
                          <img
                            src={order.receiptImageUrl}
                            alt="إيصال"
                            className="w-20 h-20 object-cover rounded-lg mb-1 cursor-pointer"
                            onClick={() =>
                              window.open(order.receiptImageUrl, "_blank")
                            }
                          />
                          <a
                            href={order.receiptImageUrl}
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
                            order.tempOrderStatus ||
                            order.orderStatus ||
                            "pending"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;

                            setAttractionOrders((prevOrders) =>
                              prevOrders.map((o) =>
                                o.id === order.id
                                  ? { ...o, tempOrderStatus: newStatus }
                                  : o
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
                    <td className="py-3 px-2 text-sm min-w-[130px]">
                      <div className="flex flex-col gap-2">
                        <select
                          value={
                            order.tempPaymentStatus ||
                            order.paymentStatus ||
                            "unpaid"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;

                            setAttractionOrders((prevOrders) =>
                              prevOrders.map((o) =>
                                o.id === order.id
                                  ? { ...o, tempPaymentStatus: newStatus }
                                  : o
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
                    <td className="py-3 px-4 text-sm">
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-lg transition-colors"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminAttractionPayments;
