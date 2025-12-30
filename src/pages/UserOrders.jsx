import React, { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";

import { FaEye, FaImage, FaTimes } from "react-icons/fa";
import {
  formatPrice,
  formatDateArabic,
  calculateCreationOrder,
} from "../utils/orderUtils";

const statusMessages = {
  pending: {
    orderStatus: "جاري تجهيز طلبك",
    paymentStatus: "في انتظار التحويل البنكي",
    color: "text-yellow-600",
    bgColor: "bg-yellow-50",
    borderColor: "border-yellow-200",
  },
  ready: {
    orderStatus: "طلبك جاهز",
    paymentStatus: "في انتظار التحويل البنكي",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
  },
  completed: {
    orderStatus: "تم اكتمال طلبك",
    paymentStatus: "تم استلام التحويل",
    color: "text-green-600",
    bgColor: "bg-green-50",
    borderColor: "border-green-200",
  },
  cancelled: {
    orderStatus: "تم إلغاء الطلب",
    paymentStatus: "تم إلغاء الطلب",
    color: "text-red-600",
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
  },
  paid: {
    paymentStatus: "تم استلام التحويل",
    color: "text-green-600",
    bgColor: "bg-green-50",
    borderColor: "border-green-200",
  },
  unpaid: {
    paymentStatus: "في انتظار التحويل البنكي",
    color: "text-yellow-600",
    bgColor: "bg-yellow-50",
    borderColor: "border-yellow-200",
  },
  pending_review: {
    paymentStatus: "جاري مراجعة الحوالة",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
  },
};

const UserOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { currentUser } = useAuth();

  // Helper function to safely get values with fallback
  const getSafeValue = (value, fallback = "-") => {
    if (value === null || value === undefined || value === "") {
      return fallback;
    }
    return value;
  };

  useEffect(() => {
    let mounted = true;

    const fetchOrders = async () => {
      if (!currentUser) {
        setError("يجب تسجيل الدخول لعرض الطلبات");
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const ordersQuery = query(
          collection(db, "bookings"),
          where("userId", "==", currentUser.uid),
          where("paymentStatus", "in", [
            "paid",
            "completed",
            "cancelled",
            "pending_review",
          ])
        );

        const ordersSnapshot = await getDocs(ordersQuery);

        ordersSnapshot.docs.forEach((doc, index) => {
          const data = doc.data();

        });

        if (mounted) {
          const ordersData = ordersSnapshot.docs
            .map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
            // Include all orders regardless of receipt status
            // .filter((order) =>
            //   order.paymentStatus === "pending_review"
            //     ? order.receiptImage
            //     : true
            // )
            // Sort by createdAt in descending order (newest first)
            .sort((a, b) => {
              const dateA = new Date(a.createdAt);
              const dateB = new Date(b.createdAt);
              return dateB - dateA; // Newest first
            });

          ordersData.forEach((order, index) => {

          });

          // Calculate creation order for each order based on creation time
          // For each order type, get ALL orders of that type to calculate correct creation order
          const ordersWithCreationOrder = await Promise.all(
            ordersData.map(async (order) => {
              const productType = order.productType || "store";

              // For Hajj products, use the same logic as AdminAlhajFormSubmissions
              if (order.isHajjProduct && productType === "trip") {

                const allHajjBookingsQuery = query(
                  collection(db, "bookings"),
                  where("productType", "==", "trip"),
                  where("isHajjProduct", "==", true)
                );
                const allHajjBookingsSnapshot = await getDocs(
                  allHajjBookingsQuery
                );
                const allHajjBookings = allHajjBookingsSnapshot.docs.map(
                  (doc) => ({
                    id: doc.id,
                    ...doc.data(),
                  })
                );

                const creationOrder = calculateCreationOrder(
                  order.id,
                  allHajjBookings
                );

                return { ...order, creationOrder };
              }

              // For Umrah products, use specific Umrah query
              if (order.isUmrahProduct && productType === "trip") {

                const allUmrahBookingsQuery = query(
                  collection(db, "bookings"),
                  where("productType", "==", "trip"),
                  where("isUmrahProduct", "==", true)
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

                const creationOrder = calculateCreationOrder(
                  order.id,
                  allUmrahBookings
                );

                return { ...order, creationOrder };
              }

              // For other product types, use the original logic but ensure consistency

              const sameTypeOrdersQuery = query(
                collection(db, "bookings"),
                where("productType", "==", productType)
              );
              const sameTypeOrdersSnapshot = await getDocs(sameTypeOrdersQuery);
              const sameTypeOrders = sameTypeOrdersSnapshot.docs.map(
                (docSnapshot) => ({
                  id: docSnapshot.id,
                  ...docSnapshot.data(),
                })
              );

              const creationOrder = calculateCreationOrder(
                order.id,
                sameTypeOrders
              );

              return { ...order, creationOrder };
            })
          );

          setOrders(ordersWithCreationOrder);
          setError("");
        }
      } catch (err) {

        if (mounted) {
          setError("حدث خطأ في تحميل الطلبات");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    // Cleanup function
    return () => {
      mounted = false;
    };
  }, [currentUser]);

  const getStatusStyle = (status) => {
    return statusMessages[status] || statusMessages.pending;
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="flex justify-center items-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-8 min-h-screen mt-20 mb-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-12 text-center text-[hsl(173,100%,25%)] relative">
            طلباتي
            <span className="absolute bottom-[-20px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
          </h1>

          {error ? (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg text-center">
              {error}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-gray-50 p-8 rounded-lg text-center">
              <p className="text-gray-600">لا توجد طلبات حالية</p>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order, _index) => (
                <div
                  key={order.id}
                  className="bg-white rounded-lg shadow-lg p-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Order Details */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                        تفاصيل الطلب
                      </h3>
                      <div className="space-y-2">
                        <p>
                          <span className="font-medium">
                            {order.productType === "hotel"
                              ? "الفندق:"
                              : order.productType === "trip"
                              ? order.isHajjProduct
                                ? "الحج:"
                                : order.isUmrahProduct
                                ? "العمرة:"
                                : "الرحلة:"
                              : order.productType === "visa"
                              ? "التأشيرة:"
                              : order.productType === "transportation"
                              ? "المواصلات:"
                              : order.productType === "attraction"
                              ? "المزارات:"
                              : order.productType === "flight_search"
                              ? "البحث عن الطيران:"
                              : order.productType === "store"
                              ? "المنتج:"
                              : "المنتج:"}
                          </span>{" "}
                          <span className="text-gray-600">
                            {getSafeValue(order.productName, "طلب مخصص")}
                          </span>
                        </p>
                        {order.productType === "hotel" && order.hotelData && (
                          <p>
                            <span className="font-medium">الموقع:</span>{" "}
                            <span className="text-gray-600">
                              {order.hotelData.location === "makkah"
                                ? "مكة المكرمة"
                                : order.hotelData.location === "madinah"
                                ? "المدينة المنورة"
                                : getSafeValue(order.hotelData.location)}
                            </span>
                          </p>
                        )}
                        {order.productType === "hotel" && (
                          <p>
                            <span className="font-medium">عدد الليالي:</span>{" "}
                            <span className="text-gray-600">
                              {getSafeValue(order.nights, "-")}{" "}
                              {order.nights ? "ليلة" : ""}
                            </span>
                          </p>
                        )}
                        {order.productType === "trip" && order.tripFormData && (
                          <>
                            {order.tripFormData["اسم المعتمر"] && (
                              <p>
                                <span className="font-medium">
                                  اسم المعتمر:
                                </span>{" "}
                                <span className="text-gray-600">
                                  {getSafeValue(
                                    order.tripFormData["اسم المعتمر"]
                                  )}
                                </span>
                              </p>
                            )}
                            {order.tripFormData["نوع الحجز"] && (
                              <p>
                                <span className="font-medium">نوع الحجز:</span>{" "}
                                <span className="text-gray-600">
                                  {getSafeValue(
                                    order.tripFormData["نوع الحجز"]
                                  )}
                                </span>
                              </p>
                            )}
                          </>
                        )}
                        {order.productType === "trip" && order.hajjFormData && (
                          <>
                            {order.hajjFormData["اسم الحاج"] && (
                              <p>
                                <span className="font-medium">اسم الحاج:</span>{" "}
                                <span className="text-gray-600">
                                  {getSafeValue(
                                    order.hajjFormData["اسم الحاج"]
                                  )}
                                </span>
                              </p>
                            )}
                            {order.hajjCategory && (
                              <p>
                                <span className="font-medium">نوع الحج:</span>{" "}
                                <span className="text-gray-600">
                                  {order.hajjCategory === "hajj_domestic"
                                    ? "حج الداخل"
                                    : order.hajjCategory ===
                                      "hajj_international"
                                    ? "حج الخارج"
                                    : getSafeValue(order.hajjCategory)}
                                </span>
                              </p>
                            )}
                          </>
                        )}
                        {order.productType === "flight_search" && (
                          <>
                            {order.from && order.to && (
                              <p>
                                <span className="font-medium">المسار:</span>{" "}
                                <span className="text-gray-600">
                                  {getSafeValue(order.from)} →{" "}
                                  {getSafeValue(order.to)}
                                </span>
                              </p>
                            )}
                            {order.departureDate && (
                              <p>
                                <span className="font-medium">
                                  تاريخ المغادرة:
                                </span>{" "}
                                <span className="text-gray-600">
                                  {new Date(
                                    order.departureDate
                                  ).toLocaleDateString("ar-SA")}
                                </span>
                              </p>
                            )}
                            {order.returnDate && (
                              <p>
                                <span className="font-medium">
                                  تاريخ العودة:
                                </span>{" "}
                                <span className="text-gray-600">
                                  {new Date(
                                    order.returnDate
                                  ).toLocaleDateString("ar-SA")}
                                </span>
                              </p>
                            )}
                            {order.passengers && (
                              <p>
                                <span className="font-medium">
                                  عدد المسافرين:
                                </span>{" "}
                                <span className="text-gray-600">
                                  {getSafeValue(order.passengers.adults, 0)}{" "}
                                  بالغ،{" "}
                                  {getSafeValue(order.passengers.children, 0)}{" "}
                                  طفل،{" "}
                                  {getSafeValue(order.passengers.infants, 0)}{" "}
                                  رضيع
                                </span>
                              </p>
                            )}
                          </>
                        )}
                        <p>
                          <span className="font-medium">السعر:</span>{" "}
                          <span className="text-gray-600">
                            {formatPrice(order)}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium">تاريخ الطلب:</span>{" "}
                          <span className="text-gray-600">
                            {formatDateArabic(order.createdAt)}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Order Status */}
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)]">
                          حالة الطلب
                        </h3>
                      </div>
                      <div className="space-y-4">
                        <div
                          className={`p-4 rounded-lg ${
                            getStatusStyle(order.orderStatus).bgColor
                          } ${
                            getStatusStyle(order.orderStatus).borderColor
                          } border`}
                        >
                          <p
                            className={`${
                              getStatusStyle(order.orderStatus).color
                            }`}
                          >
                            {statusMessages[order.orderStatus]?.orderStatus ||
                              "جاري التجهيز"}
                          </p>
                        </div>
                        <div
                          className={`p-4 rounded-lg ${
                            getStatusStyle(order.paymentStatus).bgColor
                          } ${
                            getStatusStyle(order.paymentStatus).borderColor
                          } border`}
                        >
                          <p
                            className={`${
                              getStatusStyle(order.paymentStatus).color
                            }`}
                          >
                            {statusMessages[order.paymentStatus]
                              ?.paymentStatus || "في انتظار التحويل"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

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
    </>
  );
};

export default UserOrders;
