import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  updateDoc,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
  addDoc,
} from "firebase/firestore";
import "react-toastify/dist/ReactToastify.css";
import { db } from "../firebase/config";
import "react-toastify/dist/ReactToastify.css";
import Header from "../components/Header";
import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";

import whatsAppImg from "../assets/whats.png";
import SingleImageUploader from "../components/SingleImageUploader";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";
import {
  generateOrderId,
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
};

const PaymentStatus = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { convertPrice: convertPriceEGP, getCurrencySymbol: getCurrencySymbolEGP } = useCurrency();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [currentExchangeRate, setCurrentExchangeRate] = useState(20);
  const [orderIndex, setOrderIndex] = useState(0);
  const [selectedBank, setSelectedBank] = useState("saudi");

  // Function to convert price based on selected bank
  const getPriceForBank = (bank) => {
    if (!booking?.totalPrice) return 0;
    const price = parseFloat(booking.totalPrice) || 0;

    if (bank === "saudi") {
      // Convert from EGP to SAR
      return Math.ceil(price / currentExchangeRate);
    } else {
      // Keep in EGP
      return Math.ceil(price);
    }
  };

  // Function to get currency symbol based on selected bank
  const getCurrencyForBank = (bank) => {
    return bank === "saudi" ? "ريال" : "جنيه";
  };

  // Load and listen to exchange rate changes
  useEffect(() => {
    let isMounted = true;

    // Set up real-time listener for exchange rate
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Using onSnapshot for both initial load and real-time updates
    const unsubscribe = onSnapshot(settingsRef, {
      next: (docSnapshot) => {
        if (!isMounted) return;

        if (docSnapshot.exists()) {
          const rate = docSnapshot.data()?.rate;
          if (rate) {

            setCurrentExchangeRate(rate);

            // Update booking if it exists and Egyptian bank is selected
            if (booking?.id && booking?.selectedBank === "egyptian") {

              const bookingRef = doc(db, "bookings", booking.id);
              updateDoc(bookingRef, {
                exchangeRate: rate,
                updatedAt: new Date().toISOString(),
              })
                .then(() => {
                  if (!isMounted) return;
                  setBooking((prev) => ({
                    ...prev,
                    exchangeRate: rate,
                  }));

                })
                .catch((err) => {

                });
            }
          } else {

          }
        } else {

        }
      },
      error: (error) => {

      },
    });

    return () => {

      isMounted = false;
      unsubscribe();
    };
  }, [booking?.id, booking?.selectedBank, currentExchangeRate]);

  useEffect(() => {
    const bookingId = searchParams.get("bookingId");
    if (!bookingId) {
      setError("لم يتم العثور على معرف الطلب");
      setLoading(false);
      return;
    }

    const fetchBookingAndRate = async () => {
      try {
        setLoading(true); // Ensure loading state is set

        // Get the booking data
        const bookingRef = doc(db, "bookings", bookingId);
        const bookingSnap = await getDoc(bookingRef);

        if (bookingSnap.exists()) {
          const bookingData = bookingSnap.data();

          // Always initialize exchange rate if not set
          const defaultExchangeRate = 20;
          if (!bookingData.exchangeRate) {
            bookingData.exchangeRate = defaultExchangeRate;
            // Update Firestore with default rate
            await updateDoc(bookingRef, {
              exchangeRate: defaultExchangeRate,
              updatedAt: new Date().toISOString(),
            });
          }

          // Set current exchange rate regardless of bank selection
          setCurrentExchangeRate(bookingData.exchangeRate);

          // Calculate creation order for this specific order
          // Fetch all orders of the same type without ordering to avoid composite index requirement
          const allOrdersQuery = query(
            collection(db, "bookings"),
            where("productType", "==", bookingData.productType || "store")
          );
          const allOrdersSnapshot = await getDocs(allOrdersQuery);
          const allOrders = allOrdersSnapshot.docs.map((docSnapshot) => ({
            id: docSnapshot.id,
            ...docSnapshot.data(),
          }));

          // Calculate creation order using the shared utility function
          const creationOrder = calculateCreationOrder(bookingId, allOrders);
          setOrderIndex(creationOrder);

          const bookingWithId = { id: bookingSnap.id, ...bookingData };
          setBooking(bookingWithId);
          // Set selected bank from booking data or default to saudi
          setSelectedBank(bookingData.selectedBank || "saudi");
        } else {

          setError("لم يتم العثور على الطلب");
        }
      } catch (err) {

        setError("حدث خطأ في جلب بيانات الطلب");
      } finally {
        setLoading(false);
      }
    };

    fetchBookingAndRate();
  }, [searchParams]);

  // Initialize uploadedImage when booking data is loaded
  useEffect(() => {

    if (booking?.receiptImage && !uploadedImage) {

      setUploadedImage(booking.receiptImage);
    } else {

    }
  }, [booking, uploadedImage]);

  const getStatusInfo = (status, type) => {
    const statusInfo = statusMessages[status] || statusMessages.pending;
    return type === "order" ? statusInfo.orderStatus : statusInfo.paymentStatus;
  };

  const getStatusStyle = (status) => {
    return statusMessages[status] || statusMessages.pending;
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="flex justify-center items-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </>
    );
  }

  return (
    <>
      <ToastContainer position="top-center" dir="rtl" />
      <Header />
      <div className="container mx-auto px-4 py-8 min-h-screen mt-8">
        <div className="max-w-2xl mx-auto mt-8 mb-12 bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-3xl font-bold text-center mb-8 text-[hsl(173,100%,25%)]">
            حالة الطلب
          </h1>

          {error ? (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg text-center">
              {error}
            </div>
          ) : booking ? (
            <>
              <div className="space-y-6">
                {/* Order Status */}
                <div
                  className={`p-4 rounded-lg ${
                    getStatusStyle(booking.orderStatus).bgColor
                  } ${getStatusStyle(booking.orderStatus).borderColor} border`}
                >
                  <h2 className="text-lg font-semibold mb-2 text-[hsl(173,100%,25%)]">
                    حالة الطلب
                  </h2>
                  <p
                    className={`text-xl ${
                      getStatusStyle(booking.orderStatus).color
                    }`}
                  >
                    {getStatusInfo(booking.orderStatus, "order")}
                  </p>
                </div>

                {/* Payment Status */}
                <div
                  className={`p-4 rounded-lg ${
                    getStatusStyle(booking.paymentStatus).bgColor
                  } ${
                    getStatusStyle(booking.paymentStatus).borderColor
                  } border`}
                >
                  <h2 className="text-lg font-semibold mb-2 text-[hsl(173,100%,25%)]">
                    حالة الدفع
                  </h2>
                  <p
                    className={`text-xl ${
                      getStatusStyle(booking.paymentStatus).color
                    }`}
                  >
                    {getStatusInfo(booking.paymentStatus, "payment")}
                  </p>
                </div>

                {/* Order Details */}
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  <h2 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    تفاصيل الطلب
                  </h2>
                  <p>
                    <span className="font-medium text-[hsl(173,100%,25%)]">
                      رقم الطلب:
                    </span>{" "}
                    <span className="text-gray-700">
                      {generateOrderId(booking, orderIndex)}
                    </span>
                  </p>
                  <p>
                    <span className="font-medium text-[hsl(173,100%,25%)]">
                      {booking.productType === "hotel"
                        ? "الفندق:"
                        : booking.productType === "trip"
                        ? "الباقة:"
                        : "المنتج:"}
                    </span>{" "}
                    <span className="text-gray-700">{booking.productName}</span>
                  </p>
                  {booking.productType === "hotel" && booking.hotelData && (
                    <>
                      <p>
                        <span className="font-medium text-[hsl(173,100%,25%)]">
                          الموقع:
                        </span>{" "}
                        <span className="text-gray-700">
                          {booking.hotelData.location === "makkah"
                            ? "مكة المكرمة"
                            : booking.hotelData.location === "madinah"
                            ? "المدينة المنورة"
                            : booking.hotelData.location}
                        </span>
                      </p>
                      <p>
                        <span className="font-medium text-[hsl(173,100%,25%)]">
                          عدد الليالي:
                        </span>{" "}
                        <span className="text-gray-700">
                          {booking.nights || 1} ليلة
                        </span>
                      </p>
                      {booking.discountInfo && (
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            الخصم المطبق:
                          </span>{" "}
                          <span className="text-green-600">
                            {booking.discountInfo.type === "percent"
                              ? `${booking.discountInfo.value}%`
                              : `${booking.discountInfo.value} ريال`}
                          </span>
                        </p>
                      )}
                    </>
                  )}

                  {booking.productType === "attraction" && (
                    <>
                      <p>
                        <span className="font-medium text-[hsl(173,100%,25%)]">
                          مدة الجولة:
                        </span>{" "}
                        <span className="text-gray-700">
                          {booking.duration || "-"}
                        </span>
                      </p>
                      {booking.features && booking.features.length > 0 && (
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            المميزات:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.features.map((f) => f.text).join("، ")}
                          </span>
                        </p>
                      )}
                    </>
                  )}

                  {booking.productType === "trip" && booking.tripFormData && (
                    <>
                      <p>
                        <span className="font-medium text-[hsl(173,100%,25%)]">
                          اسم المعتمر:
                        </span>{" "}
                        <span className="text-gray-700">
                          {booking.tripFormData?.["اسم المعتمر"] ||
                            booking.customerName ||
                            currentUser?.displayName ||
                            currentUser?.email?.split("@")[0] ||
                            "غير محدد"}
                        </span>
                      </p>
                      {booking.tripFormData["نوع الحجز"] && (
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            نوع الحجز:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.tripFormData["نوع الحجز"]}
                          </span>
                        </p>
                      )}
                      {booking.tripFormData["هل يرافقك أطفال في الرحلة ؟"] && (
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            الأطفال:
                          </span>{" "}
                          <span className="text-gray-700">
                            {
                              booking.tripFormData[
                                "هل يرافقك أطفال في الرحلة ؟"
                              ]
                            }
                          </span>
                        </p>
                      )}
                      {booking.tripFormData["ماء زمزم"] && (
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            ماء زمزم:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.tripFormData["ماء زمزم"]}
                          </span>
                        </p>
                      )}
                      {booking.tripFormData["ملابس الاحرام"] && (
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            ملابس الإحرام:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.tripFormData["ملابس الاحرام"]}
                          </span>
                        </p>
                      )}
                    </>
                  )}

                  {booking.productType === "flight" &&
                    booking.flightDetails && (
                      <>
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            نوع الرحلة:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.flightDetails.tripType === "roundTrip"
                              ? "ذهاب وعودة"
                              : "ذهاب فقط"}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            من:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.flightDetails.from}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            إلى:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.flightDetails.to}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            تاريخ المغادرة:
                          </span>{" "}
                          <span className="text-gray-700">
                            {new Date(
                              booking.flightDetails.departureDate
                            ).toLocaleDateString("ar-SA")}
                          </span>
                        </p>
                        {booking.flightDetails.returnDate && (
                          <p>
                            <span className="font-medium text-[hsl(173,100%,25%)]">
                              تاريخ العودة:
                            </span>{" "}
                            <span className="text-gray-700">
                              {new Date(
                                booking.flightDetails.returnDate
                              ).toLocaleDateString("ar-SA")}
                            </span>
                          </p>
                        )}
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            عدد المسافرين:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.flightDetails.passengers.adults +
                              booking.flightDetails.passengers.children +
                              booking.flightDetails.passengers.infants}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium text-[hsl(173,100%,25%)]">
                            فئة المقعد:
                          </span>{" "}
                          <span className="text-gray-700">
                            {booking.flightDetails.cabinClass === "economy"
                              ? "الاقتصادية"
                              : booking.flightDetails.cabinClass === "business"
                              ? "رجال الأعمال"
                              : booking.flightDetails.cabinClass === "first"
                              ? "الدرجة الأولى"
                              : booking.flightDetails.cabinClass}
                          </span>
                        </p>
                      </>
                    )}
                  <p>
                    <span className="font-medium text-[hsl(173,100%,25%)]">
                      السعر الإجمالي:
                    </span>{" "}
                    <span className="text-gray-700">
                      {formatPrice(booking)}
                    </span>
                  </p>
                  <p>
                    <span className="font-medium text-[hsl(173,100%,25%)]">
                      تاريخ الطلب:
                    </span>{" "}
                    <span className="text-gray-700">
                      {formatDateArabic(booking.createdAt)}
                    </span>
                  </p>
                </div>

                {booking.paymentStatus === "unpaid" && (
                  <>
                    {booking.paymentMethod === "bank" ? (
                      // Bank Transfer Payment
                      <div className="space-y-4">
                        <div className="bg-white shadow-lg border border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)] p-4 rounded-lg">
                          <h3 className="text-xl font-semibold mb-4">
                            تعليمات الدفع
                          </h3>
                          <div className="space-y-6">
                        <div className="mb-4">
                          <h4 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                            البنوك المتاحة للتحويل
                          </h4>
                          <p className="text-sm text-gray-600 mb-4">
                            يرجى اختيار الحساب البنكي الذي تريد التحويل إليه:
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                          {/* Saudi Account */}
                          <div
                            className={`bg-white shadow-lg p-6 rounded-lg border-2 transition-all cursor-pointer ${
                              selectedBank === "saudi"
                                ? "border-[hsl(173,100%,25%)] ring-2 ring-[hsl(173,100%,25%)] ring-opacity-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                            onClick={() => setSelectedBank("saudi")}
                          >
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                  <svg
                                    className="w-8 h-8 text-blue-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                    />
                                  </svg>
                                </div>
                                <div>
                                  <h4 className="text-[hsl(173,100%,25%)] text-xl font-bold">
                                    مصرف الراجحي
                                  </h4>
                                  <p className="text-sm text-gray-600 mt-1">
                                    المبلغ المطلوب:{" "}
                                    <span className="font-bold text-[hsl(173,100%,25%)] text-lg">
                                      {getPriceForBank("saudi")} {getCurrencyForBank("saudi")}
                                    </span>
                                  </p>
                                </div>
                              </div>
                              <div
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                                  selectedBank === "saudi"
                                    ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,25%)]"
                                    : "border-gray-300"
                                }`}
                              >
                                {selectedBank === "saudi" && (
                                  <div className="w-3 h-3 rounded-full bg-white"></div>
                                )}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <div>
                                <p className="text-gray-600 text-sm mb-1">
                                  اسم المحول له:
                                </p>
                                <p className="text-[hsl(173,100%,25%)] font-semibold">
                                  Tawaia and Dyafa Est.
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم الحساب:
                                </p>
                                <div className="flex items-center gap-2">
                                  <p
                                    className="font-mono text-lg font-bold text-[hsl(173,100%,25%)] bg-gray-50 px-3 py-2 rounded flex-1"
                                    dir="ltr"
                                  >
                                    552608016059943
                                  </p>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(
                                        "552608016059943"
                                      );
                                      toast.success("تم نسخ رقم الحساب");
                                    }}
                                    className="p-2 hover:bg-gray-100 rounded cursor-pointer"
                                    title="نسخ"
                                  >
                                    <svg
                                      className="w-5 h-5 text-gray-600"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                              <div>
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم الآيبان:
                                </p>
                                <div className="flex items-center gap-2">
                                  <p
                                    className="font-mono text-lg font-bold text-[hsl(173,100%,25%)] bg-gray-50 px-3 py-2 rounded flex-1"
                                    dir="ltr"
                                  >
                                    SA2980000552608016059943
                                  </p>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(
                                        "SA2980000552608016059943"
                                      );
                                      toast.success("تم نسخ رقم الآيبان");
                                    }}
                                    className="p-2 hover:bg-gray-100 rounded cursor-pointer"
                                    title="نسخ"
                                  >
                                    <svg
                                      className="w-5 h-5 text-gray-600"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                              <div>
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم السويفت:
                                </p>
                                <div className="flex items-center gap-2">
                                  <p
                                    className="font-mono text-lg font-bold text-[hsl(173,100%,25%)] bg-gray-50 px-3 py-2 rounded flex-1"
                                    dir="ltr"
                                  >
                                    RJHISARI
                                  </p>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText("RJHISARI");
                                      toast.success("تم نسخ رقم السويفت");
                                    }}
                                    className="p-2 hover:bg-gray-100 rounded cursor-pointer"
                                    title="نسخ"
                                  >
                                    <svg
                                      className="w-5 h-5 text-gray-600"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Egyptian Account */}
                          <div
                            className={`bg-white shadow-lg p-6 rounded-lg border-2 transition-all cursor-pointer ${
                              selectedBank === "egyptian"
                                ? "border-[hsl(173,100%,25%)] ring-2 ring-[hsl(173,100%,25%)] ring-opacity-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                            onClick={() => setSelectedBank("egyptian")}
                          >
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                                  <svg
                                    className="w-8 h-8 text-teal-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                    />
                                  </svg>
                                </div>
                                <div>
                                  <h4 className="text-[hsl(173,100%,25%)] text-xl font-bold">
                                    البنك التجاري الدولي CIB
                                  </h4>
                                  <p className="text-sm text-gray-600 mt-1">
                                    المبلغ المطلوب:{" "}
                                    <span className="font-bold text-[hsl(173,100%,25%)] text-lg">
                                      {getPriceForBank("egyptian")} {getCurrencyForBank("egyptian")}
                                    </span>
                                  </p>
                                </div>
                              </div>
                              <div
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                                  selectedBank === "egyptian"
                                    ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,25%)]"
                                    : "border-gray-300"
                                }`}
                              >
                                {selectedBank === "egyptian" && (
                                  <div className="w-3 h-3 rounded-full bg-white"></div>
                                )}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <div>
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم الحساب:
                                </p>
                                <div className="flex items-center gap-2">
                                  <p
                                    className="font-mono text-lg font-bold text-[hsl(173,100%,25%)] bg-gray-50 px-3 py-2 rounded flex-1"
                                    dir="ltr"
                                  >
                                    100066100205
                                  </p>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(
                                        "100066100205"
                                      );
                                      toast.success("تم نسخ رقم الحساب");
                                    }}
                                    className="p-2 hover:bg-gray-100 rounded cursor-pointer"
                                    title="نسخ"
                                  >
                                    <svg
                                      className="w-5 h-5 text-gray-600"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                              <div>
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم الآيبان:
                                </p>
                                <div className="flex items-center gap-2">
                                  <p
                                    className="font-mono text-lg font-bold text-[hsl(173,100%,25%)] bg-gray-50 px-3 py-2 rounded flex-1"
                                    dir="ltr"
                                  >
                                    EG050010016400000100066100205
                                  </p>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(
                                        "EG050010016400000100066100205"
                                      );
                                      toast.success("تم نسخ رقم الآيبان");
                                    }}
                                    className="p-2 hover:bg-gray-100 rounded cursor-pointer"
                                    title="نسخ"
                                  >
                                    <svg
                                      className="w-5 h-5 text-gray-600"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white shadow-lg p-6 rounded-lg border-2 border-[hsl(173,100%,25%)] mt-6">
                          <h4 className="text-[hsl(173,100%,25%)] text-xl font-bold mb-4 pb-2 border-b-2 border-[hsl(173,100%,25%)]">
                            إرفاق صورة إيصال التحويل
                          </h4>
                          <div className="space-y-4">
                            <SingleImageUploader
                              onImageUpload={async (imageUrl) => {
                                try {

                                  if (!imageUrl) {

                                    toast.error(
                                      "فشل في رفع الصورة. حاول مرة أخرى."
                                    );
                                    return;
                                  }

                                  // Debug log for received URL

                                  // Set states first to show immediate feedback
                                  setUploadedImage(imageUrl);

                                  // Update Firestore
                                  const bookingRef = doc(
                                    db,
                                    "bookings",
                                    booking.id
                                  );

                                  // Create update data
                                  const updateData = {
                                    receiptImage: imageUrl,
                                    updatedAt: new Date().toISOString(),
                                  };

                                  // Update Firestore
                                  await updateDoc(bookingRef, updateData);

                                  // Update local booking state
                                  setBooking((prev) => ({
                                    ...prev,
                                    ...updateData,
                                  }));

                                  // Fetch the latest data
                                  const updatedDoc = await getDoc(bookingRef);
                                  const freshData = updatedDoc.data();

                                  // Update local states with fresh data

                                  setUploadedImage(imageUrl);
                                  setBooking((prev) => {
                                    const newState = {
                                      ...prev,
                                      receiptImage: imageUrl,
                                      updatedAt: new Date().toISOString(),
                                    };

                                    return newState;
                                  });

                                  toast.success("تم رفع الإيصال بنجاح");
                                } catch (err) {

                                  toast.error(
                                    "حدث خطأ أثناء رفع الصورة. الرجاء المحاولة مرة أخرى"
                                  );
                                }
                              }}
                              imageUrl={booking.receiptImage}
                            />
                            {/* {booking.receiptImage && (
                              <a
                                href="https://api.whatsapp.com/send/?phone=966557123435&text&type=phone_number&app_absent=0"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-3 bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg transition-colors mt-4"
                              >
                                <img
                                  src={whatsAppImg}
                                  alt="WhatsApp"
                                  className="w-32 h-32 object-contain"
                                  style={{ width: "128px", height: "128px" }}
                                />
                                <span className="text-2xl font-bold">
                                  إرسال الإيصال عبر الواتساب
                                </span>
                              </a>
                            )} */}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-sm bg-white/5 p-3 rounded">
                          <p>
                            * يرجى إرسال صورة من إيصال التحويل إلى واتساب الشركة
                          </p>
                          <a
                            href="https://api.whatsapp.com/send/?phone=966557123435&text&type=phone_number&app_absent=0"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src={whatsAppImg}
                              alt="WhatsApp"
                              className="w-8 h-8 cursor-pointer hover:opacity-80 transition-opacity"
                            />
                          </a>
                        </div>
                        </div>
                      </div>
                    </div>
                    ) : (
                      // Credit Card or Mada Payment
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
                        <h3 className="text-xl font-semibold mb-2 text-blue-800">
                          تم استلام بيانات الدفع
                        </h3>
                        <p className="text-blue-700">
                          {booking.paymentMethod === "credit_card"
                            ? "تم استلام بيانات بطاقتك الائتمانية. سيتم معالجة الدفع قريباً."
                            : "تم استلام بيانات بطاقة مدى. سيتم معالجة الدفع قريباً."}
                        </p>
                        {booking.cardData && (
                          <div className="mt-4 text-sm text-gray-600">
                            <p>
                              البطاقة: **** **** ****{" "}
                              {booking.cardData.cardNumber?.slice(-4) || "****"}
                            </p>
                            <p>
                              تاريخ الانتهاء: {booking.cardData.expiryMonth}/
                              {booking.cardData.expiryYear}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {booking.paymentStatus === "unpaid" &&
                booking.paymentMethod === "bank" && (
                  <div className="mt-8 text-center">
                  <button
                    onClick={async () => {
                      try {
                        // More detailed logging

                        // Check if either state has the image
                        const hasReceipt = Boolean(
                          uploadedImage || booking?.receiptImage
                        );

                        if (!hasReceipt) {
                          toast.error("الرجاء رفع صورة إيصال التحويل أولاً");
                          return;
                        }

                      const bookingRef = doc(db, "bookings", booking.id);

                      // Preserve selectedBank and exchangeRate when updating
                      const updateData = {
                        paymentStatus: "pending_review", // Set to pending_review so it appears in UserOrders
                        orderStatus: "ready", // Update order status to ready
                        updatedAt: new Date().toISOString(),
                        selectedBank: selectedBank, // Save the selected bank
                        exchangeRate: currentExchangeRate, // Save the current exchange rate
                        isHajjProduct: booking.isHajjProduct || false, // Ensure Hajj flag is preserved
                        isUmrahProduct: booking.isUmrahProduct || false, // Ensure Umrah flag is preserved
                      };

                      // If this is an Umrah product, create a submission in umrahFormSubmissions

                      if (booking.isUmrahProduct && booking.tripCategory) {
                        try {

                          // Create submission data for AdminUmrahFormSubmissions
                          const submissionData = {
                            productType: "trip",
                            productName: booking.productName,
                            productId: booking.productId,
                            totalPrice: booking.totalPrice,
                            originalPrice:
                              booking.originalPrice || booking.totalPrice,
                            customerName: booking.customerName,
                            customerPhone: booking.customerPhone,
                            customerEmail: booking.customerEmail,
                            userId: booking.userId,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                            status: "pending", // Default status for new submissions

                            // Trip-specific data
                            tripCategory: booking.tripCategory,
                            // Use the actual form data from UmrahBookingModal instead of hardcoded values
                            tripFormData: booking.tripFormData || {
                              "اسم المعتمر":
                                booking.customerName ||
                                currentUser?.displayName ||
                                "غير محدد",
                              "رقم الجوال":
                                booking.customerPhone ||
                                currentUser?.phoneNumber ||
                                currentUser?.phone ||
                                "غير محدد",
                              "البريد الإلكتروني":
                                booking.customerEmail ||
                                currentUser?.email ||
                                "غير محدد",
                              "مدة البرنامج": "حسب الباقة المختارة",
                              "إختر الخدمات المطلوبة":
                                booking.selectedOptions?.map(
                                  (opt) => opt.label
                                ) || [],
                              "إختر الفنادق المطلوبة": ["حسب الباقة المختارة"],
                              "ملاحظات إضافية": `تم الحجز من خلال الموقع - رقم الطلب: ${booking.id}`,
                            },
                            // Use the actual images from the form instead of empty object
                            tripImages: booking.tripImages || {},
                            receiptImage: booking.receiptImage, // Include receipt image

                            // Include custom fields data if available
                            customFieldsData: booking.customFieldsData || {},

                            // Link to the original booking
                            bookingId: booking.id,
                            paymentMethod: "bank_transfer",
                            selectedBank: booking.selectedBank || "غير محدد",
                            exchangeRate: booking.exchangeRate || 20,
                          };

                          // Add submission to umrahFormSubmissions collection
                          const submissionRef = await addDoc(
                            collection(db, "umrahFormSubmissions"),
                            submissionData
                          );

                          // Update the booking to reference the submission
                          updateData.umrahSubmissionId = submissionRef.id;
                        } catch (err) {

                          // Don't fail the payment process if submission creation fails
                        }
                      } else {

                      }

                      // If this is a Hajj product, create a submission in alhajFormSubmissions

                      const isHajjProduct =
                        booking.isHajjProduct ||
                        (booking.category &&
                          (booking.category === "hajj_domestic" ||
                            booking.category === "hajj_international"));

                      if (isHajjProduct) {
                        try {

                          // Determine Hajj category
                          const hajjCategory =
                            booking.hajjCategory ||
                            (booking.category === "hajj_domestic"
                              ? "hajj_domestic"
                              : "hajj_international");

                          // Create submission data for AdminAlhajFormSubmissions
                          const submissionData = {
                            productType: "trip",
                            productName: booking.productName,
                            productId: booking.productId,
                            totalPrice: booking.totalPrice,
                            originalPrice:
                              booking.originalPrice || booking.totalPrice,
                            customerName: booking.customerName,
                            customerPhone: booking.customerPhone,
                            customerEmail: booking.customerEmail,
                            userId: booking.userId,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                            status: "pending", // Default status for new submissions

                            // Hajj-specific data
                            hajjCategory: hajjCategory,
                            // Use the actual form data from HajjBookingModal instead of hardcoded values
                            hajjFormData: booking.hajjFormData || {
                              "اسم الحاج":
                                booking.customerName ||
                                currentUser?.displayName ||
                                "غير محدد",
                              "رقم الجوال":
                                booking.customerPhone ||
                                currentUser?.phoneNumber ||
                                currentUser?.phone ||
                                "غير محدد",
                              "البريد الإلكتروني":
                                booking.customerEmail ||
                                currentUser?.email ||
                                "غير محدد",
                              "مدة البرنامج": "حسب الباقة المختارة",
                              "إختر الخدمات المطلوبة":
                                booking.selectedOptions?.map(
                                  (opt) => opt.label
                                ) || [],
                              "إختر الفنادق المطلوبة": ["حسب الباقة المختارة"],
                              "ملاحظات إضافية": `تم الحجز من خلال الموقع - رقم الطلب: ${booking.id}`,
                            },
                            // Use the actual images from the form instead of empty object
                            hajjImages: booking.hajjImages || {},
                            receiptImage: booking.receiptImage, // Include receipt image

                            // Link to the original booking
                            bookingId: booking.id,
                            paymentMethod: "bank_transfer",
                            selectedBank: booking.selectedBank || "غير محدد",
                            exchangeRate: booking.exchangeRate || 20,
                          };

                          // Add submission to alhajFormSubmissions collection
                          const submissionRef = await addDoc(
                            collection(db, "alhajFormSubmissions"),
                            submissionData
                          );

                          // Update the booking to reference the submission
                          updateData.hajjSubmissionId = submissionRef.id;
                        } catch (err) {

                          // Don't fail the payment process if submission creation fails
                        }
                      } else {

                      }

                      // Ensure selectedBank and exchangeRate are preserved
                      if (booking.selectedBank) {
                        updateData.selectedBank = booking.selectedBank;
                      }
                      if (booking.exchangeRate) {
                        updateData.exchangeRate = booking.exchangeRate;
                      }

                      await updateDoc(bookingRef, updateData);

                      // Verify the update was successful by reading the document again
                      const updatedDoc = await getDoc(bookingRef);
                      const updatedData = updatedDoc.data();

                      // Show success message
                      toast.success(
                        "تم إرسال الحوالة بنجاح! سيتم مراجعتها من قبل الإدارة."
                      );

                      // Navigate to payment complete page after a short delay
                      setTimeout(() => {
                        navigate(`/payment-complete?bookingId=${booking.id}`);
                      }, 2000);
                    } catch (err) {

                        toast.error(
                          "حدث خطأ أثناء إرسال الحوالة. الرجاء المحاولة مرة أخرى"
                        );
                      }
                    }}
                    className="inline-block cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors"
                  >
                    إرسال الحوالة
                  </button>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </>
  );
};

export default PaymentStatus;
