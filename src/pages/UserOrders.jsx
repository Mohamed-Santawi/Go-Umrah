import React, { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { motion } from "framer-motion";
import { FaEye, FaImage, FaTimes } from "react-icons/fa";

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

  // Generate sequential order ID with specific prefixes
  const generateOrderId = (order, index) => {
    const number = (index + 1).toString().padStart(2, "0");

    switch (order.productType) {
      case "flight_search":
        return `GF${number}`;
      case "hotel":
        return `GH${number}`;
      case "trip":
        return `GU${number}`;
      case "visa":
        return `GV${number}`;
      case "transportation":
        return `GT${number}`;
      case "attraction":
        return `GA${number}`;
      case "store":
        return `GS${number}`;
      default:
        return `GO${number}`; // General orders
    }
  };

  // Helper function to safely get values with fallback
  const getSafeValue = (value, fallback = "-") => {
    if (value === null || value === undefined || value === "") {
      return fallback;
    }
    return value;
  };

  // Helper function to format price
  const formatPrice = (order) => {
    if (!order.totalPrice) return "-";

    if (order.selectedBank === "egyptian") {
      const exchangeRate = order.exchangeRate || 8.5;
      const egyptianPrice = (order.totalPrice * exchangeRate).toLocaleString(
        "ar-EG"
      );
      return `${egyptianPrice} جنيه`;
    }

    return `${order.totalPrice} ر.س`;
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

        if (mounted) {
          const ordersData = ordersSnapshot.docs
            .map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
            // Only include orders that have a receipt if status is pending_review
            .filter((order) =>
              order.paymentStatus === "pending_review"
                ? order.receiptImage
                : true
            )
            // Sort by createdAt in descending order (newest first)
            .sort((a, b) => {
              const dateA = new Date(a.createdAt);
              const dateB = new Date(b.createdAt);
              return dateB - dateA; // Newest first
            });

          setOrders(ordersData);
          setError("");
        }
      } catch (err) {
        console.error("Error fetching orders:", err);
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
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-8 min-h-screen mt-20 mb-12">
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 1.5,
            ease: [0.43, 0.13, 0.23, 0.96], // Custom easing curve for smoother motion
            delay: 0.3, // Add a slight delay for better effect
            opacity: { duration: 2 }, // Fade in takes longer
            scale: { duration: 1.8 }, // Scale animation is slower
          }}
          className="max-w-4xl mx-auto"
        >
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
              {orders.map((order, index) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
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
                          <span className="font-medium">رقم الطلب:</span>{" "}
                          <span className="text-gray-600 font-mono">
                            {generateOrderId(order, index)}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium">
                            {order.productType === "hotel"
                              ? "الفندق:"
                              : order.productType === "trip"
                              ? "الرحلة:"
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
                            {new Date(order.createdAt).toLocaleDateString(
                              "ar-SA"
                            )}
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

                  {/* Receipt Image */}
                  {order.receiptImage && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                        صورة الإيصال
                      </h3>
                      <button
                        onClick={() => {
                          setSelectedImage({
                            url: order.receiptImage,
                            name: "إيصال التحويل",
                            type: "image/jpeg",
                          });
                          setShowImageModal(true);
                        }}
                        className="inline-block"
                      >
                        <img
                          src={order.receiptImage}
                          alt="إيصال التحويل"
                          onError={(e) => {
                            e.target.onerror = null; // Prevent infinite loop
                            e.target.src =
                              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Cpath d='M5 21h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z'/%3E%3Cpath d='M9 9l6 6'/%3E%3Cpath d='M15 9l-6 6'/%3E%3C/svg%3E";
                            e.target.classList.add("bg-gray-100");
                            e.target.classList.add("p-4");
                          }}
                          className="max-w-xs rounded-lg shadow-md hover:shadow-lg transition-shadow object-cover cursor-pointer"
                          loading="lazy"
                        />
                      </button>
                      {order.paymentStatus === "pending_review" && (
                        <p className="mt-2 text-sm text-gray-600">
                          جاري مراجعة الإيصال من قبل الإدارة
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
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

      <Footer />
    </>
  );
};

export default UserOrders;
