import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc, onSnapshot } from "firebase/firestore";
import "react-toastify/dist/ReactToastify.css";
import { db } from "../firebase/config";
import "react-toastify/dist/ReactToastify.css";
import Header from "../components/Header";
import Footer from "../components/Footer";

import whatsAppImg from "../assets/whats.png";
import SingleImageUploader from "../components/SingleImageUploader";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";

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
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [currentExchangeRate, setCurrentExchangeRate] = useState(20);

  // Load and listen to exchange rate changes
  useEffect(() => {
    let isMounted = true;
    console.log("Setting up exchange rate listener...");

    // Set up real-time listener for exchange rate
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Using onSnapshot for both initial load and real-time updates
    const unsubscribe = onSnapshot(settingsRef, {
      next: (doc) => {
        if (!isMounted) return;

        if (doc.exists()) {
          const rate = doc.data()?.rate;
          if (rate) {
            console.log("Exchange rate received:", rate);
            setCurrentExchangeRate(rate);

            // Update booking if it exists and Egyptian bank is selected
            if (booking?.id && booking?.selectedBank === "egyptian") {
              console.log("Updating booking with new rate:", rate);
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
                  console.log("Booking updated successfully with new rate");
                })
                .catch((err) => {
                  console.error("Failed to update booking with new rate:", err);
                });
            }
          } else {
            console.log("Exchange rate document exists but no rate found");
          }
        } else {
          console.log(
            "No exchange rate document found, using default rate:",
            currentExchangeRate
          );
        }
      },
      error: (error) => {
        console.error("Exchange rate listener error:", error);
      },
    });

    return () => {
      console.log("Cleaning up exchange rate listener");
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
        console.log("=== Fetching Booking Debug ===");
        console.log("Fetching booking ID:", bookingId);

        // Get the booking data
        const bookingRef = doc(db, "bookings", bookingId);
        const bookingSnap = await getDoc(bookingRef);

        if (bookingSnap.exists()) {
          const bookingData = bookingSnap.data();
          console.log("Raw booking data from Firestore:", bookingData);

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
          console.log("Using exchange rate:", bookingData.exchangeRate);
          console.log("Updated booking data:", bookingData);
          setBooking({ id: bookingSnap.id, ...bookingData });
        } else {
          console.log("No booking found with ID:", bookingId);
          setError("لم يتم العثور على الطلب");
        }
      } catch (err) {
        console.error("Error fetching booking:", err);
        setError("حدث خطأ في جلب بيانات الطلب");
      } finally {
        setLoading(false);
      }
    };

    fetchBookingAndRate();
  }, [searchParams]);

  // Initialize uploadedImage when booking data is loaded
  useEffect(() => {
    console.log("=== Booking Change Debug ===");
    console.log("Booking state:", booking);
    console.log("Current uploadedImage state:", uploadedImage);

    if (booking?.receiptImage && !uploadedImage) {
      console.log("Found receiptImage in booking:", booking.receiptImage);
      setUploadedImage(booking.receiptImage);
    } else {
      console.log(
        "No receiptImage found in booking or uploadedImage already set"
      );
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
        <Footer />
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
                    <span className="text-gray-700">{booking.id}</span>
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
                          {booking.tripFormData["اسم المعتمر"] || "غير محدد"}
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
                      {booking.totalPrice} ر.س
                    </span>
                  </p>
                  <p>
                    <span className="font-medium text-[hsl(173,100%,25%)]">
                      تاريخ الطلب:
                    </span>{" "}
                    <span className="text-gray-700">
                      {new Date(booking.createdAt).toLocaleDateString("ar-SA")}
                    </span>
                  </p>
                </div>

                {booking.paymentStatus === "unpaid" && (
                  <div className="space-y-4">
                    <div className="bg-white shadow-lg border border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)] p-4 rounded-lg">
                      <h3 className="text-xl font-semibold mb-4">
                        تعليمات الدفع
                      </h3>
                      <div className="space-y-6">
                        <div className="flex gap-4 mb-4">
                          <label className="flex items-center gap-2 bg-white/10 p-3 rounded-lg cursor-pointer">
                            <input
                              type="radio"
                              name="paymentBank"
                              value="saudi"
                              defaultChecked={
                                !booking.selectedBank ||
                                booking.selectedBank === "saudi"
                              }
                              onChange={async () => {
                                try {
                                  const bookingRef = doc(
                                    db,
                                    "bookings",
                                    booking.id
                                  );
                                  await updateDoc(bookingRef, {
                                    selectedBank: "saudi",
                                    updatedAt: new Date().toISOString(),
                                  });
                                  setBooking((prev) => ({
                                    ...prev,
                                    selectedBank: "saudi",
                                  }));
                                } catch (err) {
                                  console.error(
                                    "Error updating bank selection:",
                                    err
                                  );
                                }
                              }}
                              className="w-4 h-4 text-[hsl(173,100%,25%)]"
                            />
                            <span className="font-bold text-[hsl(173,100%,25%)]">
                              الحساب السعودي
                            </span>
                          </label>
                          <label className="flex items-center gap-2 bg-white/10 p-3 rounded-lg cursor-pointer">
                            <input
                              type="radio"
                              name="paymentBank"
                              value="egyptian"
                              defaultChecked={
                                booking.selectedBank === "egyptian"
                              }
                              onChange={async () => {
                                try {
                                  const bookingRef = doc(
                                    db,
                                    "bookings",
                                    booking.id
                                  );

                                  console.log(
                                    "=== EGYPTIAN BANK SELECTION DEBUG ==="
                                  );
                                  console.log(
                                    "Current exchange rate:",
                                    currentExchangeRate
                                  );
                                  console.log("Booking ID:", booking.id);

                                  // Update local state first for immediate UI feedback
                                  setBooking((prev) => ({
                                    ...prev,
                                    selectedBank: "egyptian",
                                    exchangeRate: currentExchangeRate,
                                  }));

                                  // Then update Firestore
                                  const egyptianUpdateData = {
                                    selectedBank: "egyptian",
                                    exchangeRate: currentExchangeRate,
                                    updatedAt: new Date().toISOString(),
                                  };

                                  console.log(
                                    "Updating Firestore with:",
                                    egyptianUpdateData
                                  );
                                  await updateDoc(
                                    bookingRef,
                                    egyptianUpdateData
                                  );

                                  // Verify the Egyptian bank update
                                  const verifyDoc = await getDoc(bookingRef);
                                  const verifyData = verifyDoc.data();
                                  console.log(
                                    "Verified Egyptian bank update:",
                                    verifyData
                                  );
                                  console.log(
                                    "=== END EGYPTIAN BANK SELECTION DEBUG ==="
                                  );

                                  console.log(
                                    "Switched to Egyptian bank with rate:",
                                    currentExchangeRate
                                  );
                                  toast.success("تم تحديث اختيار البنك بنجاح");
                                } catch (err) {
                                  console.error(
                                    "Error updating bank selection:",
                                    err
                                  );
                                  toast.error("حدث خطأ في تحديث اختيار البنك");
                                  // Revert local state on error
                                  setBooking((prev) => ({
                                    ...prev,
                                    selectedBank: "saudi",
                                  }));
                                }
                              }}
                              className="w-4 h-4 text-[hsl(173,100%,25%)]"
                            />
                            <span className="font-bold text-[hsl(173,100%,25%)]">
                              الحساب المصري
                            </span>
                          </label>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                          {/* Saudi Account */}
                          <div
                            className={`bg-white shadow-lg p-6 rounded-lg border-2 transition-all ${
                              !booking.selectedBank ||
                              booking.selectedBank === "saudi"
                                ? "border-[hsl(173,100%,25%)]"
                                : "border-gray-200"
                            }`}
                          >
                            <h4 className="text-[hsl(173,100%,25%)] text-xl font-bold mb-4 pb-2 border-b-2 border-[hsl(173,100%,25%)]">
                              الحساب السعودي
                            </h4>
                            <div className="space-y-4">
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-[hsl(173,100%,25%)] font-semibold text-lg">
                                  Al-Rajhi Bank | الراجحي بنك
                                </p>
                              </div>
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-[hsl(173,100%,25%)] font-semibold">
                                  Tawaia and Dyafa Est.
                                </p>
                                <p className="text-[hsl(173,100%,25%)] font-semibold">
                                  مؤسسة توعية وضيافة
                                </p>
                              </div>
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم الحساب
                                </p>
                                <p
                                  className="font-mono text-lg font-bold text-[hsl(173,100%,25%)]"
                                  dir="ltr"
                                >
                                  552 608 016 059 943
                                </p>
                              </div>
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-gray-600 text-sm mb-1">
                                  IBAN
                                </p>
                                <p
                                  className="font-mono text-lg font-bold text-[hsl(173,100%,25%)]"
                                  dir="ltr"
                                >
                                  SA29 8000 0552 6080 1605 9943
                                </p>
                              </div>
                              <div className="pt-2">
                                <p className="text-gray-600 text-sm mb-1">
                                  المبلغ المطلوب
                                </p>
                                <p className="font-mono text-2xl font-bold text-[hsl(173,100%,25%)]">
                                  {booking.totalPrice} ر.س
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Egyptian Account */}
                          <div
                            className={`bg-white shadow-lg p-6 rounded-lg border-2 transition-all ${
                              booking.selectedBank === "egyptian"
                                ? "border-[hsl(173,100%,25%)]"
                                : "border-gray-200"
                            }`}
                          >
                            <h4 className="text-[hsl(173,100%,25%)] text-xl font-bold mb-4 pb-2 border-b-2 border-[hsl(173,100%,25%)]">
                              الحساب المصري
                            </h4>
                            <div className="space-y-4">
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-[hsl(173,100%,25%)] font-semibold text-lg">
                                  البنك التجاري الدولي CIB
                                </p>
                              </div>
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-gray-600 text-sm mb-1">
                                  رقم الحساب
                                </p>
                                <p
                                  className="font-mono text-lg font-bold text-[hsl(173,100%,25%)]"
                                  dir="ltr"
                                >
                                  100 066 100 205
                                </p>
                              </div>
                              <div className="pb-3 border-b border-gray-100">
                                <p className="text-gray-600 text-sm mb-1">
                                  IBAN
                                </p>
                                <p
                                  className="font-mono text-lg font-bold text-[hsl(173,100%,25%)]"
                                  dir="ltr"
                                >
                                  EG05 0010 0164 0000 0100 0661 0020 5
                                </p>
                              </div>
                              <div className="pt-2">
                                <p className="text-gray-600 text-sm mb-1">
                                  المبلغ المطلوب
                                </p>
                                <p className="font-mono text-2xl font-bold text-[hsl(173,100%,25%)]">
                                  {currentExchangeRate ? (
                                    `${(
                                      booking.totalPrice * currentExchangeRate
                                    ).toLocaleString("ar-EG")} جنيه`
                                  ) : (
                                    <span className="text-yellow-500 text-lg">
                                      جاري تحميل سعر التحويل...
                                    </span>
                                  )}
                                </p>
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
                                  console.log("=== Image Upload Debug ===");
                                  console.log("Selected image URL:", imageUrl);
                                  console.log(
                                    "Current booking state before update:",
                                    booking
                                  );
                                  console.log(
                                    "Current uploadedImage before update:",
                                    uploadedImage
                                  );

                                  if (!imageUrl) {
                                    console.error("No image URL received");
                                    toast.error(
                                      "فشل في رفع الصورة. حاول مرة أخرى."
                                    );
                                    return;
                                  }

                                  // Debug log for received URL
                                  console.log(
                                    "Received image URL in callback:",
                                    imageUrl
                                  );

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
                                  console.log(
                                    "Attempting Firestore update with:",
                                    updateData
                                  );

                                  // Update Firestore
                                  await updateDoc(bookingRef, updateData);
                                  console.log("Firestore update completed");

                                  // Update local booking state
                                  setBooking((prev) => ({
                                    ...prev,
                                    ...updateData,
                                  }));

                                  // Fetch the latest data
                                  const updatedDoc = await getDoc(bookingRef);
                                  const freshData = updatedDoc.data();
                                  console.log(
                                    "Fresh data from Firestore:",
                                    freshData
                                  );
                                  console.log(
                                    "Receipt image in fresh data:",
                                    freshData.receiptImage
                                  );

                                  // Update local states with fresh data
                                  console.log("Updating local states...");
                                  setUploadedImage(imageUrl);
                                  setBooking((prev) => {
                                    const newState = {
                                      ...prev,
                                      receiptImage: imageUrl,
                                      updatedAt: new Date().toISOString(),
                                    };
                                    console.log("New booking state:", newState);
                                    return newState;
                                  });

                                  toast.success("تم رفع الإيصال بنجاح");
                                } catch (err) {
                                  console.error(
                                    "Error updating receipt image:",
                                    err
                                  );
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
                )}
              </div>

              <div className="mt-8 text-center">
                <button
                  onClick={async () => {
                    try {
                      // More detailed logging
                      console.log("=== SEND TRANSFER DEBUG ===");
                      console.log("Current Booking State:", booking);
                      console.log("Selected Bank:", booking?.selectedBank);
                      console.log("Exchange Rate:", booking?.exchangeRate);
                      console.log("Total Price:", booking?.totalPrice);
                      console.log(
                        "Receipt Image in Booking:",
                        booking?.receiptImage
                      );
                      console.log("Local Uploaded Image State:", uploadedImage);

                      // Check if either state has the image
                      const hasReceipt = Boolean(
                        uploadedImage || booking?.receiptImage
                      );
                      console.log("Has Receipt Image:", hasReceipt);

                      if (!hasReceipt) {
                        toast.error("الرجاء رفع صورة إيصال التحويل أولاً");
                        return;
                      }

                      const bookingRef = doc(db, "bookings", booking.id);

                      // Preserve selectedBank and exchangeRate when updating
                      const updateData = {
                        paymentStatus: "pending_review",
                        orderStatus: "ready", // Update order status to ready
                        updatedAt: new Date().toISOString(),
                      };

                      // Ensure selectedBank and exchangeRate are preserved
                      if (booking.selectedBank) {
                        updateData.selectedBank = booking.selectedBank;
                      }
                      if (booking.exchangeRate) {
                        updateData.exchangeRate = booking.exchangeRate;
                      }

                      console.log("Updating booking with data:", updateData);
                      await updateDoc(bookingRef, updateData);

                      // Verify the update was successful by reading the document again
                      const updatedDoc = await getDoc(bookingRef);
                      const updatedData = updatedDoc.data();
                      console.log("=== AFTER UPDATE DEBUG ===");
                      console.log("Updated document data:", updatedData);
                      console.log(
                        "Updated selectedBank:",
                        updatedData?.selectedBank
                      );
                      console.log(
                        "Updated exchangeRate:",
                        updatedData?.exchangeRate
                      );
                      console.log("=== END AFTER UPDATE DEBUG ===");

                      // Show success message
                      toast.success(
                        "تم إرسال الحوالة بنجاح! سيتم مراجعتها من قبل الإدارة."
                      );

                      // Navigate to payment complete page after a short delay
                      setTimeout(() => {
                        navigate(`/payment-complete?bookingId=${booking.id}`);
                      }, 2000);
                    } catch (err) {
                      console.error("Error sending transfer:", err);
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
            </>
          ) : null}
        </div>
      </div>
      <Footer />
    </>
  );
};

export default PaymentStatus;
