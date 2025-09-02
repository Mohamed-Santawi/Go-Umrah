import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";

const PaymentComplete = () => {
  const [searchParams] = useSearchParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBooking = async () => {
      const bookingId = searchParams.get("bookingId");
      if (!bookingId) {
        setError("لم يتم العثور على معرف الطلب");
        setLoading(false);
        return;
      }

      try {
        const bookingRef = doc(db, "bookings", bookingId);
        const bookingSnap = await getDoc(bookingRef);

        if (bookingSnap.exists()) {
          const bookingData = { id: bookingSnap.id, ...bookingSnap.data() };
          console.log("=== PaymentComplete DEBUG ===");
          console.log("Full booking data from Firestore:", bookingData);
          console.log("Selected bank:", bookingData.selectedBank);
          console.log("Exchange rate:", bookingData.exchangeRate);
          console.log("Total price:", bookingData.totalPrice);
          console.log("Payment status:", bookingData.paymentStatus);
          console.log("Order status:", bookingData.orderStatus);
          console.log("=== END PaymentComplete DEBUG ===");
          setBooking(bookingData);
        } else {
          setError("لم يتم العثور على الطلب");
        }
      } catch (err) {
        console.error("Error fetching booking:", err);
        setError("حدث خطأ في جلب بيانات الطلب");
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [searchParams]);

  const getProductTypeMessage = () => {
    if (!booking) return "الطلب";

    switch (booking.productType) {
      case "hotel":
        return "حجز الفندق";
      case "trip":
        return "رحلة العمرة";
      case "visa":
        return "طلب التأشيرة";
      case "transportation":
        return "حجز المواصلات";
      case "attraction":
        return "حجز الجولة السياحية";
      case "flight":
        return "حجز رحلة الطيران";
      default:
        return "الطلب";
    }
  };

  const getSuccessMessage = () => {
    const productType = getProductTypeMessage();
    return `تم إرسال حوالة ${productType} بنجاح!`;
  };

  const getDescriptionMessage = () => {
    const productType = getProductTypeMessage();
    return `سيتم مراجعة الحوالة من قبل الإدارة وتحديث حالة ${productType.toLowerCase()}`;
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

  if (error) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-12 min-h-screen mt-20">
          <div className="max-w-md mx-auto mt-8 mb-2">
            <div className="bg-red-50 border border-red-200 rounded-lg shadow-xl p-8 text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-100 flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold mb-4 text-red-600">حدث خطأ</h2>
              <p className="text-red-500 mb-8">{error}</p>
              <Link
                to="/"
                className="inline-block bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
              >
                العودة للرئيسية
              </Link>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-12 min-h-screen mt-20">
        <div className="max-w-md mx-auto mt-8 mb-2">
          <div className="bg-white rounded-lg shadow-xl p-8 text-center">
            {/* Success Icon */}
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 flex items-center justify-center">
              <svg
                className="w-12 h-12 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            {/* Success Message */}
            <h2 className="text-2xl font-bold mb-4 text-[hsl(173,100%,25%)]">
              {getSuccessMessage()}
            </h2>
            <p className="text-gray-500 mb-8">{getDescriptionMessage()}</p>

            {/* Order Details */}
            {booking && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-right">
                <h3 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
                  تفاصيل الطلب:
                </h3>
                <p className="text-sm text-gray-600 mb-1">
                  رقم الطلب: {booking.id}
                </p>
                <p className="text-sm text-gray-600 mb-1">
                  {booking.productType === "hotel" ? "الفندق:" :
                   booking.productType === "attraction" ? "الجولة:" :
                   booking.productType === "flight" ? "الرحلة:" : "المنتج:"}{" "}
                  {booking.productName}
                </p>
                <p className="text-sm text-gray-600">
                  السعر:{" "}
                  {(() => {
                    console.log("=== PRICE CALCULATION DEBUG ===");
                    console.log("booking.selectedBank:", booking.selectedBank);
                    console.log("booking.exchangeRate:", booking.exchangeRate);
                    console.log("booking.totalPrice:", booking.totalPrice);

                    const isEgyptian = booking.selectedBank === "egyptian";
                    const hasExchangeRate = booking.exchangeRate;

                    console.log("Is Egyptian bank:", isEgyptian);
                    console.log("Has exchange rate:", hasExchangeRate);

                    if (isEgyptian && hasExchangeRate) {
                      const calculatedAmount =
                        booking.totalPrice * booking.exchangeRate;
                      console.log("Calculated EGP amount:", calculatedAmount);
                      const formattedAmount =
                        calculatedAmount.toLocaleString("ar-EG");
                      console.log("Formatted EGP amount:", formattedAmount);
                      console.log("=== END PRICE CALCULATION DEBUG ===");
                      return `${formattedAmount} جنيه`;
                    } else {
                      console.log("Using SAR amount:", booking.totalPrice);
                      console.log("=== END PRICE CALCULATION DEBUG ===");
                      return `${booking.totalPrice} ر.س`;
                    }
                  })()}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <Link
                to="/user-orders"
                className="inline-block w-full bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors"
              >
                تصفح طلباتك
              </Link>
              <Link
                to="/"
                className="inline-block w-full bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
              >
                العودة للرئيسية
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default PaymentComplete;
