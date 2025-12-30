import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  where,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import {
  FaEye,
  FaCheck,
  FaTimes,
  FaClock,
  FaBuilding,
  FaPhone,
  FaEnvelope,
} from "react-icons/fa";
import { getStoreCategories } from "../services/storeCategoriesApi";
import {
  generateOrderId,
  formatPrice,
  formatDateArabic,
  formatPhoneNumber,
  calculateCreationOrder,
} from "../utils/orderUtils";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";

const AdminStoreOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState("all"); // all, pending, ready, completed, cancelled
  const [availableProductIds, setAvailableProductIds] = useState([]);

  // Get available product IDs from store categories
  useEffect(() => {
    const fetchAvailableProducts = async () => {
      try {
        const categories = await getStoreCategories();
        const productIds = [];

        categories.forEach((category) => {
          if (category.products && category.products.length > 0) {
            category.products.forEach((product) => {
              productIds.push(product.id);
            });
          }
        });

        setAvailableProductIds(productIds);
      } catch (error) {

        setAvailableProductIds([]);
      }
    };

    fetchAvailableProducts();
  }, []);

  useEffect(() => {
    if (availableProductIds.length === 0) {
      setLoading(false);
      return;
    }

    // Query only store orders for products that exist in the store
    const q = query(
      collection(db, "bookings"),
      where("productType", "==", "store"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const ordersData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Filter orders to only include those with productId that exists in store
      const filteredOrders = ordersData.filter((order) =>
        availableProductIds.includes(order.productId)
      );

      // Calculate creation order for each order based on creation time
      // First, get ALL store orders (not just filtered ones) to calculate correct creation order
      const allStoreOrdersQuery = query(
        collection(db, "bookings"),
        where("productType", "==", "store")
      );
      const allStoreOrdersSnapshot = await getDocs(allStoreOrdersQuery);
      const allStoreOrders = allStoreOrdersSnapshot.docs.map((docSnapshot) => ({
        id: docSnapshot.id,
        ...docSnapshot.data(),
      }));

      // Filter to only include orders for available products
      const availableStoreOrders = allStoreOrders.filter((order) =>
        availableProductIds.includes(order.productId)
      );

      // Calculate creation order for each filtered order using all available store orders
      const ordersWithCreationOrder = filteredOrders.map((order) => {
        const creationOrder = calculateCreationOrder(
          order.id,
          availableStoreOrders
        );
        return { ...order, creationOrder };
      });

      setOrders(ordersWithCreationOrder);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [availableProductIds]);

  const filteredOrders = orders.filter((order) => {
    if (filter === "all") return true;
    return order.orderStatus === filter;
  });

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: {
        color: "bg-yellow-100 text-yellow-800",
        icon: <FaClock />,
        text: "في الانتظار",
      },
      ready: {
        color: "bg-blue-100 text-blue-800",
        icon: <FaCheck />,
        text: "جاهز",
      },
      completed: {
        color: "bg-green-100 text-green-800",
        icon: <FaCheck />,
        text: "مكتمل",
      },
      cancelled: {
        color: "bg-red-100 text-red-800",
        icon: <FaTimes />,
        text: "ملغي",
      },
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
        {config.icon}
        {config.text}
      </span>
    );
  };

  const getPaymentStatusBadge = (status) => {
    const statusConfig = {
      unpaid: {
        color: "bg-yellow-100 text-yellow-800",
        icon: <FaClock />,
        text: "غير مدفوع",
      },
      pending_review: {
        color: "bg-blue-100 text-blue-800",
        icon: <FaClock />,
        text: "قيد المراجعة",
      },
      paid: {
        color: "bg-green-100 text-green-800",
        icon: <FaCheck />,
        text: "مدفوع",
      },
    };

    const config = statusConfig[status] || statusConfig.unpaid;
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
        {config.icon}
        {config.text}
      </span>
    );
  };

  const formatDate = (timestamp) => {
    const { combined } = formatGregorianDateTime(timestamp);
    return combined === "-" ? "غير محدد" : combined;
  };

  const handleOrderAction = async (orderId, action) => {
    try {
      const orderRef = doc(db, "bookings", orderId);
      const updateData = {
        updatedAt: new Date().toISOString(),
      };

      if (action === "approve") {
        updateData.paymentStatus = "paid";
        updateData.orderStatus = "completed";
      } else if (action === "decline") {
        updateData.paymentStatus = "unpaid";
        updateData.orderStatus = "cancelled";
      }

      await updateDoc(orderRef, updateData);
      alert(`تم ${action === "approve" ? "الموافقة على" : "رفض"} الطلب بنجاح`);
    } catch (error) {

      if (error.code === "permission-denied") {
        alert(
          "خطأ في الصلاحيات: لا يمكن تحديث الطلب. يرجى التحقق من إعدادات Firebase"
        );
      } else {
        alert("حدث خطأ في تحديث الطلب");
      }
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (
      !window.confirm(
        "هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء."
      )
    ) {
      return;
    }

    try {
      const orderRef = doc(db, "bookings", orderId);
      await deleteDoc(orderRef);
      alert("تم حذف الطلب بنجاح");
    } catch (error) {

      if (error.code === "permission-denied") {
        alert(
          "خطأ في الصلاحيات: لا يمكن حذف الطلب. يرجى التحقق من إعدادات Firebase"
        );
      } else {
        alert("حدث خطأ في حذف الطلب");
      }
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
            طلبات المتجر
          </h1>
          <div className="flex gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            >
              <option value="all">جميع الطلبات</option>
              <option value="pending">في الانتظار</option>
              <option value="ready">جاهز</option>
              <option value="completed">مكتمل</option>
              <option value="cancelled">ملغي</option>
            </select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {orders.length}
            </div>
            <div className="text-gray-600">إجمالي الطلبات</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-yellow-600">
              {orders.filter((r) => r.orderStatus === "pending").length}
            </div>
            <div className="text-gray-600">في الانتظار</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-green-600">
              {orders.filter((r) => r.orderStatus === "completed").length}
            </div>
            <div className="text-gray-600">مكتمل</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-blue-600">
              {orders.filter((r) => r.paymentStatus === "paid").length}
            </div>
            <div className="text-gray-600">مدفوع</div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المنتج
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    العميل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    رقم الطلب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    حالة الطلب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    حالة الدفع
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المبلغ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    التاريخ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOrders.map((order, index) => (
                  <tr
                    key={`order-${order.id}-${index}`}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FaBuilding className="h-5 w-5 text-gray-400 ml-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {order.productName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {order.productType}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {order.customerName}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        <FaPhone className="h-3 w-3" />
                        {formatPhoneNumber(order.customerPhone)}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        <FaEnvelope className="h-3 w-3" />
                        {order.customerEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {generateOrderId(order, order.creationOrder)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(order.orderStatus)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getPaymentStatusBadge(order.paymentStatus)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {order.totalPrice} ر.س
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedOrder(order);
                            setShowModal(true);
                          }}
                          className="text-[hsl(173,100%,25%)] cursor-pointer hover:text-[hsl(173,100%,35%)]"
                          title="عرض التفاصيل"
                        >
                          <FaEye />
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order.id)}
                          className="text-red-600 cursor-pointer hover:text-red-800"
                          title="حذف الطلب"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Detail Modal */}
        {showModal && selectedOrder && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    تفاصيل طلب المتجر -{" "}
                    {generateOrderId(
                      selectedOrder,
                      selectedOrder.creationOrder
                    )}
                  </h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Product Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      معلومات المنتج
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>اسم المنتج:</strong> {selectedOrder.productName}
                      </p>
                      <p>
                        <strong>نوع المنتج:</strong> {selectedOrder.productType}
                      </p>
                      <p>
                        <strong>السعر الأساسي:</strong>{" "}
                        {selectedOrder.basePrice} ر.س
                      </p>
                      <p>
                        <strong>السعر الإجمالي:</strong>{" "}
                        {formatPrice(selectedOrder)}
                      </p>
                      {selectedOrder.originalPrice && (
                        <p>
                          <strong>السعر الأصلي:</strong>{" "}
                          {selectedOrder.originalPrice} ر.س
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      معلومات العميل
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>اسم العميل:</strong>{" "}
                        {selectedOrder.customerName || "-"}
                      </p>
                      <p>
                        <strong>البريد الإلكتروني:</strong>{" "}
                        {selectedOrder.customerEmail || "-"}
                      </p>
                      <p>
                        <strong>رقم الهاتف:</strong>{" "}
                        {formatPhoneNumber(selectedOrder.customerPhone)}
                      </p>
                    </div>
                  </div>

                  {/* Order Status */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      حالة الطلب
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>حالة الطلب:</strong>{" "}
                        {getStatusBadge(selectedOrder.orderStatus)}
                      </p>
                      <p>
                        <strong>حالة الدفع:</strong>{" "}
                        {getPaymentStatusBadge(selectedOrder.paymentStatus)}
                      </p>
                      <p>
                        <strong>طريقة الدفع:</strong>{" "}
                        {selectedOrder.paymentMethod || "تحويل بنكي"}
                      </p>
                      <p>
                        <strong>تاريخ الإنشاء:</strong>{" "}
                        {formatDateArabic(selectedOrder.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* Selected Options */}
                  {selectedOrder.selectedOptions &&
                    selectedOrder.selectedOptions.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                          الخيارات المحددة
                        </h4>
                        <div className="space-y-2 text-sm">
                          {selectedOrder.selectedOptions.map(
                            (option, index) => (
                              <div
                                key={index}
                                className="bg-gray-50 p-3 rounded-lg"
                              >
                                <p>
                                  <strong>{option.name || "الخيار"}:</strong> {option.label || option.value}
                                </p>
                                {option.price > 0 && (
                                  <p>
                                    <strong>السعر:</strong> {option.price} ر.س
                                  </p>
                                )}
                                {option.values && (
                                  <p>
                                    <strong>القيم:</strong>{" "}
                                    {option.values.join(", ")}
                                  </p>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  {/* Color, Size, and Custom Text (if available) */}
                  {(selectedOrder.selectedColor ||
                    selectedOrder.selectedSize ||
                    selectedOrder.customText) && (
                      <div className="space-y-4">
                        <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                          تفاصيل المنتج المخصص
                        </h4>
                        <div className="space-y-2 text-sm bg-blue-50 p-4 rounded-lg">
                          {selectedOrder.selectedColor && (
                            <div className="flex items-center gap-2">
                              <strong>اللون المختار:</strong>
                              <span className="px-3 py-1 bg-white rounded border">
                                {selectedOrder.selectedColor}
                              </span>
                            </div>
                          )}
                          {selectedOrder.selectedSize && (
                            <div className="flex items-center gap-2">
                              <strong>المقاس المختار:</strong>
                              <span className="px-3 py-1 bg-white rounded border">
                                {selectedOrder.selectedSize}
                              </span>
                            </div>
                          )}
                          {selectedOrder.customText && (
                            <div>
                              <strong>النص المخصص:</strong>
                              <div className="mt-1 p-2 bg-white rounded border border-gray-300">
                                {selectedOrder.customText}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                </div>

                <div className="mt-6 flex justify-between gap-3">
                  <div className="flex gap-3">
                    {selectedOrder.paymentStatus === "pending_review" && (
                      <>
                        <button
                          onClick={() => {
                            handleOrderAction(selectedOrder.id, "approve");
                            setShowModal(false);
                          }}
                          className="bg-green-600 text-white cursor-pointer px-4 py-2 rounded-md hover:bg-green-700 flex items-center gap-2"
                        >
                          <FaCheck />
                          موافقة
                        </button>
                        <button
                          onClick={() => {
                            handleOrderAction(selectedOrder.id, "decline");
                            setShowModal(false);
                          }}
                          className="bg-red-600 text-white cursor-pointer px-4 py-2 rounded-md hover:bg-red-700 flex items-center gap-2"
                        >
                          <FaTimes />
                          رفض
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => setShowModal(false)}
                    className="bg-gray-300 text-gray-700 cursor-pointer px-4 py-2 rounded-md hover:bg-gray-400"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminStoreOrders;
