import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext";

import { doc, getDoc, collection, addDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import visa from "../assets/payment/visa.png";
import mastercard from "../assets/payment/mastercard.png";
import applepay from "../assets/payment/apple-pay.png";
import { Helmet } from "react-helmet-async";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || ""; // Set this in your .env for production

const CheckoutPage = () => {
  const params = useParams();
  const navigate = useNavigate();
  const { productId } = params;
  const { currentUser } = useAuth();
  const [order, setOrder] = useState(null);
  const [_product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  // Function to get the best available phone number
  const getBestPhoneNumber = async () => {
    // First try to get from currentUser
    if (currentUser?.phoneNumber || currentUser?.phone) {
      return currentUser.phoneNumber || currentUser.phone;
    }

    // If not available, try to fetch from Firestore user profile
    if (currentUser?.uid) {
      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.phoneNumber || userData.phone) {
            return userData.phoneNumber || userData.phone;
          }
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
      }
    }

    return "-";
  };

  useEffect(() => {
    const fetchOrderAndProduct = async () => {
      setLoading(true);
      setError("");

      if (!currentUser) {
        setError("يجب تسجيل الدخول أولاً.");
        setLoading(false);
        return;
      }

      // Strict check for productId format
      if (
        !productId ||
        typeof productId !== "string" ||
        productId.trim() === ""
      ) {
        setError(
          "لم يتم تحديد المنتج بشكل صحيح. الرجاء العودة واختيار المنتج مرة أخرى."
        );
        console.error("Invalid or missing productId in URL params");
        setLoading(false);
        return;
      }

      try {
        // Get the checkout data from session storage
        const rawCheckoutData = sessionStorage.getItem("checkoutData");

        let checkoutData = {};
        try {
          checkoutData = JSON.parse(rawCheckoutData || "{}");
        } catch (parseError) {
          console.error("Failed to parse checkout data:", parseError);
          setError("بيانات الطلب غير صحيحة. الرجاء المحاولة مرة أخرى.");
          setLoading(false);
          return;
        }

        // Check if this is a flight booking (productId starts with "flight-")
        if (
          productId.startsWith("flight-") &&
          checkoutData.productType === "flight"
        ) {
          // For flight bookings, use the data directly from session storage
          const orderData = {
            productDetails: {
              id: productId,
              name: checkoutData.productName,
              price: checkoutData.totalPrice || 500, // Default flight price
              basePrice: checkoutData.basePrice || 500,
              description: "حجز رحلة طيران",
              imageUrl:
                checkoutData.imageUrl ||
                "https://via.placeholder.com/300x200?text=Flight",
              productType: "flight",
              flightDetails: checkoutData.flightDetails,
              userDetails: {
                userName: checkoutData.userName,
                userEmail: checkoutData.userEmail,
                userPhone: checkoutData.userPhone,
                emergencyContact: checkoutData.emergencyContact,
              },
            },
          };

          setProduct({
            id: productId,
            name: checkoutData.productName,
            description: "حجز رحلة طيران",
            imageUrl:
              checkoutData.imageUrl ||
              "https://via.placeholder.com/300x200?text=Flight",
          });
          setOrder(orderData);
          setLoading(false);
          return;
        }

        if (!checkoutData.productId) {
          console.error("No productId in checkoutData:", checkoutData);
          // Try to use the productId from URL as fallback
          if (productId) {
            checkoutData.productId = productId;
            checkoutData.productType = "store"; // Default to store product
          } else {
            setError("لم يتم العثور على بيانات الطلب.");
            setLoading(false);
            return;
          }
        }

        // Handle different product types
        if (checkoutData.productType === "hotel") {
          // For hotel bookings, use the data directly from session storage
          const orderData = {
            productDetails: {
              id: checkoutData.productId,
              name: checkoutData.productName,
              price: checkoutData.totalPrice,
              basePrice: checkoutData.basePrice,
              description: checkoutData.hotelData?.description || "حجز فندق",
              imageUrl: checkoutData.hotelData?.imageUrl,
              productType: "hotel",
              hotelData: checkoutData.hotelData,
              nights: checkoutData.nights,
              checkInDate: checkoutData.checkInDate,
              checkOutDate: checkoutData.checkOutDate,
              discountInfo: checkoutData.discountInfo,
              originalPrice: checkoutData.originalPrice,
              selectedOptions: checkoutData.selectedOptions || [],
            },
          };

          setProduct(checkoutData.hotelData);
          setOrder(orderData);
        } else if (checkoutData.productType === "attraction") {
          // For attraction bookings, use the data directly from session storage
          const orderData = {
            productDetails: {
              id: checkoutData.productId,
              name: checkoutData.productName,
              price: checkoutData.totalPrice,
              basePrice: checkoutData.basePrice,
              description: checkoutData.description || "حجز جولة سياحية",
              imageUrl: checkoutData.imageUrl,
              productType: "attraction",
              duration: checkoutData.duration,
              features: checkoutData.features || [],
              selectedOptions: checkoutData.selectedOptions || [],
              tripDate: checkoutData.tripDate,
              tripTime: checkoutData.tripTime,
            },
          };

          setProduct({
            id: checkoutData.productId,
            name: checkoutData.productName,
            description: checkoutData.description,
            imageUrl: checkoutData.imageUrl,
          });
          setOrder(orderData);
        } else if (checkoutData.productType === "flight") {
          // For flight bookings, use the data directly from session storage
          const orderData = {
            productDetails: {
              id: "flight-" + Date.now(),
              name: checkoutData.productName,
              price: checkoutData.totalPrice || 500, // Default flight price
              basePrice: checkoutData.basePrice || 500,
              description: "حجز رحلة طيران",
              imageUrl:
                checkoutData.imageUrl ||
                "https://via.placeholder.com/300x200?text=Flight",
              productType: "flight",
              flightDetails: checkoutData.flightDetails,
              userDetails: {
                userName: checkoutData.userName,
                userEmail: checkoutData.userEmail,
                userPhone: checkoutData.userPhone,
                emergencyContact: checkoutData.emergencyContact,
              },
            },
          };

          setProduct({
            id: "flight-" + Date.now(),
            name: checkoutData.productName,
            description: "حجز رحلة طيران",
            imageUrl:
              checkoutData.imageUrl ||
              "https://via.placeholder.com/300x200?text=Flight",
          });
          setOrder(orderData);
        } else if (checkoutData.productType === "trip") {
          // For trip bookings, use the data directly from session storage
          const orderData = {
            productDetails: {
              id: checkoutData.productId,
              name: checkoutData.productName,
              price: checkoutData.totalPrice,
              basePrice: checkoutData.basePrice,
              description: checkoutData.description || "حجز رحلة",
              imageUrl: checkoutData.imageUrl,
              productType: "trip",
              selectedOptions: checkoutData.selectedOptions || [],
              orderId: checkoutData.orderId,
            },
          };

          setProduct({
            id: checkoutData.productId,
            name: checkoutData.productName,
            description: checkoutData.description,
            imageUrl: checkoutData.imageUrl,
          });
          setOrder(orderData);
        } else {
          // For other products (store products), fetch from Firestore
          const docRef = doc(db, "products", productId);

          const docSnap = await getDoc(docRef);

          if (!docSnap.exists()) {
            console.error("Product not found in Firestore for ID:", productId);
            setError("لم يتم العثور على المنتج.");
            setLoading(false);
            return;
          }

          const productData = { id: docSnap.id, ...docSnap.data() };

          // Merge product data with checkout data
          const orderData = {
            productDetails: {
              ...productData,
              price: checkoutData.totalPrice || productData.price,
              basePrice: productData.price,
              selectedOptions: checkoutData.selectedOptions || [],
            },
          };

          setProduct(productData);
          setOrder(orderData);
        }
      } catch {
        setError("حدث خطأ أثناء تحميل الطلب.");
      } finally {
        setLoading(false);
      }
    };
    fetchOrderAndProduct();
  }, [productId, currentUser]);

  if (!currentUser) {
    return (
      <>
        <Header />
        <div className="text-center py-40 text-red-600">
          يجب تسجيل الدخول أولاً
        </div>
        <Footer />
      </>
    );
  }

  // Helper: Format order details for display
  const renderOrderDetails = () => {
    if (!order) return null;

    const productDetails = order.productDetails;

    // Handle different data structures - prioritize the values object from Firestore
    const finalPrice = productDetails?.price || "-";

    return (
      <div>
        {/* Product Details Section */}
        <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-200">
          <h3 className="text-xl font-bold mb-4 text-[hsl(173,100%,25%)]">
            {order.productDetails?.productType === "hotel"
              ? "تفاصيل الفندق"
              : order.productDetails?.productType === "flight"
              ? "تفاصيل الرحلة"
              : order.productDetails?.productType === "trip"
              ? "تفاصيل الرحلة"
              : "تفاصيل المنتج"}
          </h3>
          <div className="mb-3">
            <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
              {order.productDetails?.productType === "hotel"
                ? "اسم الفندق:"
                : order.productDetails?.productType === "flight"
                ? "تفاصيل الرحلة:"
                : order.productDetails?.productType === "trip"
                ? "اسم الرحلة:"
                : "اسم المنتج:"}
            </span>{" "}
            <span className="font-bold text-xl text-[hsl(45,85%,60%)]">
              {order.productDetails?.name || "-"}
            </span>
          </div>
          <div className="mb-3">
            <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
              {order.productDetails?.productType === "hotel"
                ? "الموقع:"
                : order.productDetails?.productType === "flight"
                ? "تفاصيل الرحلة:"
                : order.productDetails?.productType === "trip"
                ? "الوصف:"
                : "الوصف:"}
            </span>{" "}
            <span className="text-gray-700">
              {order.productDetails?.productType === "hotel"
                ? order.productDetails?.hotelData?.location === "makkah"
                  ? "مكة المكرمة"
                  : order.productDetails?.hotelData?.location === "madinah"
                  ? "المدينة المنورة"
                  : order.productDetails?.description || "-"
                : order.productDetails?.productType === "flight"
                ? "رحلة طيران"
                : order.productDetails?.description || "-"}
            </span>
          </div>
          {order.productDetails?.productType === "hotel" && (
            <div className="mb-3">
              <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                عدد الليالي:
              </span>{" "}
              <span className="text-gray-700">
                {order.productDetails?.nights || 1} ليلة
              </span>
            </div>
          )}
          {order.productDetails?.productType === "attraction" && (
            <div className="mb-3">
              <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                مدة الجولة:
              </span>{" "}
              <span className="text-gray-700">
                {order.productDetails?.duration || "-"}
              </span>
            </div>
          )}

          {order.productDetails?.productType === "flight" &&
            order.productDetails?.flightDetails && (
              <div className="mb-4 space-y-3">
                <div className="mb-3">
                  <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                    من:
                  </span>{" "}
                  <span className="text-gray-700">
                    {order.productDetails.flightDetails.from || "-"}
                  </span>
                </div>
                <div className="mb-3">
                  <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                    إلى:
                  </span>{" "}
                  <span className="text-gray-700">
                    {order.productDetails.flightDetails.to || "-"}
                  </span>
                </div>
                <div className="mb-3">
                  <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                    تاريخ المغادرة:
                  </span>{" "}
                  <span className="text-gray-700">
                    {order.productDetails.flightDetails.departureDate
                      ? new Date(
                          order.productDetails.flightDetails.departureDate
                        ).toLocaleDateString("ar-SA")
                      : "-"}
                  </span>
                </div>
                {order.productDetails.flightDetails.returnDate && (
                  <div className="mb-3">
                    <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                      تاريخ العودة:
                    </span>{" "}
                    <span className="text-gray-700">
                      {new Date(
                        order.productDetails.flightDetails.returnDate
                      ).toLocaleDateString("ar-SA")}
                    </span>
                  </div>
                )}
                <div className="mb-3">
                  <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                    عدد المسافرين:
                  </span>{" "}
                  <span className="text-gray-700">
                    {order.productDetails.flightDetails.passengers
                      ? (order.productDetails.flightDetails.passengers.adults ||
                          0) +
                        (order.productDetails.flightDetails.passengers
                          .children || 0) +
                        (order.productDetails.flightDetails.passengers
                          .infants || 0)
                      : "-"}
                  </span>
                </div>
              </div>
            )}

          {/* Selected Options */}
          {order.productDetails?.selectedOptions &&
            order.productDetails.selectedOptions.length > 0 && (
              <div className="mb-4">
                <span className="font-semibold text-lg text-[hsl(173,100%,25%)] block mb-2">
                  الخيارات المحددة:
                </span>
                <div className="space-y-2">
                  {order.productDetails.selectedOptions.map((option, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm border border-gray-100"
                    >
                      <div className="flex-1">
                        <span className="text-[hsl(173,100%,25%)] text-lg font-medium">
                          {option.label || option.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mr-4 border-r pr-4 border-gray-200">
                        <span className="font-semibold text-[hsl(173,100%,25%)] text-lg whitespace-nowrap">
                          {option.price} ر.س
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Price Section */}
          <div className="space-y-3 mt-6">
            {/* Base Price */}
            {/* <div className="bg-white p-3 rounded-lg">
              <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                السعر الأساسي:
              </span>{" "}
              <span className="font-bold text-xl text-gray-800">
                {order.productDetails?.basePrice || "-"} ر.س
              </span>
            </div> */}

            {/* Total Price */}
            <div className="p-3 bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(178,100%,25%)] rounded-lg">
              <span className="font-semibold text-xl text-white">
                السعر الإجمالي:
              </span>{" "}
              <span className="text-3xl font-extrabold text-[hsl(45,85%,60%)] animate-pulse">
                {finalPrice} ر.س
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Paymob Integration (Production: call backend)
  const handlePay = async () => {
    setPaying(true);
    setError("");
    try {
      // Get the best available phone number
      const bestPhoneNumber = await getBestPhoneNumber();

      // Create booking record
      const bookingRef = collection(db, "bookings");
      // Create booking data object
      const bookingData = {
        productId: productId,
        productName: order.productDetails?.name,
        productType: order.productDetails?.productType || "store",
        totalPrice: order.productDetails?.price,
        basePrice: order.productDetails?.basePrice,
        selectedOptions: order.productDetails?.selectedOptions || [],
        customerName: currentUser.displayName || "-",
        customerEmail: currentUser.email,
        customerPhone: bestPhoneNumber,
        userId: currentUser.uid,
        orderStatus: "pending", // جاري التجهيز
        paymentStatus: "unpaid", // غير مدفوع
        paymentMethod: "bank", // Default to bank transfer
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Only add originalPrice if it exists and is not undefined
      if (order.productDetails?.originalPrice !== undefined) {
        bookingData.originalPrice = order.productDetails.originalPrice;
      }

      // Add hotel-specific data if it's a hotel booking
      if (order.productDetails?.productType === "hotel") {
        if (order.productDetails.hotelData) {
          bookingData.hotelData = order.productDetails.hotelData;
        }
        if (order.productDetails.nights !== undefined) {
          bookingData.nights = order.productDetails.nights;
        }
        if (order.productDetails.discountInfo) {
          bookingData.discountInfo = order.productDetails.discountInfo;
        }
        // New: include check-in/out and roomCounts
        if (order.productDetails?.hotelData?.pricingDetails) {
          bookingData.pricingDetails =
            order.productDetails.hotelData.pricingDetails;
        }
        if (order.productDetails?.hotelData?.roomCounts) {
          bookingData.roomCounts = order.productDetails.hotelData.roomCounts;
        }
        if (order.productDetails?.checkInDate) {
          bookingData.checkInDate = order.productDetails.checkInDate;
        }
        if (order.productDetails?.checkOutDate) {
          bookingData.checkOutDate = order.productDetails.checkOutDate;
        }
      }

      // Add attraction-specific data if it's an attraction booking
      if (order.productDetails?.productType === "attraction") {
        if (order.productDetails.duration) {
          bookingData.duration = order.productDetails.duration;
        }
        if (order.productDetails.features) {
          bookingData.features = order.productDetails.features;
        }
        if (order.productDetails.tripDate) {
          bookingData.tripDate = order.productDetails.tripDate;
        }
        if (order.productDetails.tripTime) {
          bookingData.tripTime = order.productDetails.tripTime;
        }
        // Add attraction-specific fields for admin panel
        bookingData.attractionName = order.productDetails.name;
      }

      // Add flight-specific data if it's a flight booking
      if (order.productDetails?.productType === "flight") {
        if (order.productDetails.flightDetails) {
          bookingData.flightDetails = order.productDetails.flightDetails;
        }
        if (order.productDetails.userDetails) {
          bookingData.userDetails = order.productDetails.userDetails;
        }
        // Add flight-specific fields for admin panel
        bookingData.flightName = order.productDetails.name;
      }

      // Add trip-specific data if it's a trip booking
      if (order.productDetails?.productType === "trip") {
        if (order.productDetails.orderId) {
          bookingData.orderId = order.productDetails.orderId;
        }
        // Add trip-specific fields for admin panel
        bookingData.tripName = order.productDetails.name;
      }

      // Clean up undefined values from bookingData
      const cleanBookingData = Object.fromEntries(
        Object.entries(bookingData).filter(([_, value]) => value !== undefined)
      );

      const newBooking = await addDoc(bookingRef, cleanBookingData);

      // Clear checkout data from session storage
      sessionStorage.removeItem("checkoutData");

      // Navigate to PaymentStatus page with booking ID
      navigate(`/payment-status?bookingId=${newBooking.id}`);
    } catch (err) {
      console.error("Failed to create booking:", err);
      setError("حدث خطأ في إنشاء الطلب. يرجى المحاولة مرة أخرى.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Checkout | Go Umrah</title>
        <meta
          name="description"
          content="Complete your Umrah trip booking and pay securely via Visa, Mastercard, or Apple Pay."
        />
      </Helmet>
      <Header />
      <main className="container mx-auto px-4 py-8 pt-24 sm:pt-32 min-h-[60vh]">
        <h1 className="text-4xl font-bold mb-8 text-[hsl(173,100%,25%)] text-center">
          الدفع
        </h1>

        <div className="bg-gradient-to-br from-white via-green-50 to-emerald-50 rounded-2xl shadow-2xl p-8 mb-8 max-w-2xl mx-auto border border-green-200">
          <h2 className="text-2xl font-bold mb-6 text-[hsl(173,100%,25%)] text-center">
            ملخص الطلب
          </h2>

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
              <p className="mt-2 text-[hsl(173,100%,25%)]">جاري التحميل...</p>
            </div>
          ) : error ? (
            <div className="text-red-600 bg-red-50 p-4 rounded-lg border border-red-200 text-center">
              {error}
            </div>
          ) : (
            <>
              <div className="mb-8">{renderOrderDetails()}</div>

              {/* Payment Methods Logos */}
              <div className="flex items-center justify-center gap-8 mb-8 mt-6">
                <img
                  src={visa}
                  alt="Visa"
                  className="h-12 w-auto drop-shadow-lg hover:scale-110 transition-transform duration-300"
                />
                <img
                  src={mastercard}
                  alt="Mastercard"
                  className="h-12 w-auto drop-shadow-lg hover:scale-110 transition-transform duration-300"
                />
                <img
                  src={applepay}
                  alt="Apple Pay"
                  className="h-12 w-auto drop-shadow-lg hover:scale-110 transition-transform duration-300"
                />
              </div>

              {/* Security Notice */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <svg
                    className="w-5 h-5 text-blue-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="font-semibold text-blue-800">
                    دفع آمن ومشفر
                  </span>
                </div>
                <p className="text-sm text-blue-700">
                  جميع المعاملات محمية بتقنيات التشفير المتقدمة
                </p>
              </div>
            </>
          )}

          <button
            onClick={() => {
              handlePay();
            }}
            disabled={paying || loading || !!error}
            className="w-full cursor-pointer bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(178,100%,35%)] text-white py-5 rounded-xl font-semibold text-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-2xl disabled:opacity-60 disabled:cursor-not-allowed mt-4 transform hover:-translate-y-1"
          >
            {paying ? (
              <div className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                جاري التحويل إلى الدفع...
              </div>
            ) : (
              "متابعة الدفع عبر التحويل البنكي"
            )}
          </button>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default CheckoutPage;
