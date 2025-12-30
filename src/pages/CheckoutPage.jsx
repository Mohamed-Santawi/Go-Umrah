import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";

import { useAuth } from "../context/AuthContext";
import { useAffiliateTracking } from "../hooks/useAffiliateTracking";
// Cart is intentionally not cleared on checkout; items stay until admin completes the order.

import {
  doc,
  getDoc,
  collection,
  addDoc,
  updateDoc,
  setDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";
import visa from "../assets/payment/visa.png";
import mastercard from "../assets/payment/mastercard.png";
import mada from "../assets/mada.png";
import { Helmet } from "react-helmet-async";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || ""; // Set this in your .env for production

const CheckoutPage = () => {
  const params = useParams();
  const navigate = useNavigate();
  // NOTE: in the cart-per-item flow we pass a unique token here (often cartItemId-encoded)
  // to force the route to change even when multiple cart lines share the same productId.
  const { productId: checkoutToken } = params;
  const { currentUser } = useAuth();
  const {
    affiliateCode: trackedAffiliateCode,
    affiliateId: trackedAffiliateId,
  } = useAffiliateTracking();
  const [order, setOrder] = useState(null);
  const [_product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("bank"); // "bank", "credit_card", "mada"
  const [cardData, setCardData] = useState({
    cardName: "",
    cardNumber: "",
    expiryMonth: "",
    expiryYear: "",
    cvv: "",
    saveCard: false,
  });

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
      } catch (error) {}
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

      try {
        // Check if this is a store cart, attraction cart, trip cart, or hotel cart checkout (no productId)
        if (!checkoutToken) {
          const storeCartData = sessionStorage.getItem("storeCartCheckout");
          if (storeCartData) {
            try {
              const cartCheckout = JSON.parse(storeCartData);
              if (cartCheckout.cartItems && cartCheckout.cartItems.length > 0) {
                // Determine cart type
                const isAttractionCart =
                  cartCheckout.productType === "attraction_cart";
                const isTripCart = cartCheckout.productType === "trip_cart";
                const isHotelCart = cartCheckout.productType === "hotel_cart";
                let cartTypeName = "متجر";
                let cartItemName = "منتج";
                let description = "طلب من المتجر";
                let cartId = "store_cart";

                if (isAttractionCart) {
                  cartTypeName = "جولات سياحية";
                  cartItemName = "جولة";
                  description = "طلب جولات سياحية";
                  cartId = "attraction_cart";
                } else if (isTripCart) {
                  cartTypeName = "باقات عمرة";
                  cartItemName = "باقة";
                  description = "طلب باقات عمرة";
                  cartId = "trip_cart";
                } else if (isHotelCart) {
                  cartTypeName = "فنادق";
                  cartItemName = "فندق";
                  description = "طلب فنادق";
                  cartId = "hotel_cart";
                }

                // Create order data for cart checkout
                const orderData = {
                  productDetails: {
                    id: cartId,
                    name: `سلة ${cartTypeName} (${cartCheckout.cartItems.length} ${cartItemName})`,
                    price: cartCheckout.total,
                    basePrice: cartCheckout.subtotal,
                    description: description,
                    imageUrl: cartCheckout.cartItems[0]?.image || "",
                    productType: cartId,
                    cartItems: cartCheckout.cartItems,
                    subtotal: cartCheckout.subtotal,
                    shipping: cartCheckout.shipping || 0,
                    total: cartCheckout.total,
                  },
                };

                setProduct({
                  id: cartId,
                  name: `سلة ${cartTypeName} (${cartCheckout.cartItems.length} ${cartItemName})`,
                  description: description,
                  imageUrl: cartCheckout.cartItems[0]?.image || "",
                });
                setOrder(orderData);
                setLoading(false);
                return;
              }
            } catch (parseError) {
              console.error(
                "Error parsing store cart checkout data:",
                parseError
              );
            }
          }
          setError("لم يتم العثور على بيانات السلة. الرجاء العودة إلى السلة.");
          setLoading(false);
          return;
        }

        // Strict check for productId format
        if (typeof checkoutToken !== "string" || checkoutToken.trim() === "") {
          setError(
            "لم يتم تحديد المنتج بشكل صحيح. الرجاء العودة واختيار المنتج مرة أخرى."
          );

          setLoading(false);
          return;
        }

        // Get the checkout data from session storage
        const rawCheckoutData = sessionStorage.getItem("checkoutData");

        let checkoutData = {};
        try {
          checkoutData = JSON.parse(rawCheckoutData || "{}");

          // If form data is stored separately, retrieve it
          if (checkoutData.hajjFormDataRef === "form_data_stored_separately") {
            const hajjFormData = sessionStorage.getItem("hajjFormData");
            if (hajjFormData) {
              checkoutData.hajjFormData = JSON.parse(hajjFormData);
            }
          }

          // If images are stored separately, retrieve them
          const hajjImages = sessionStorage.getItem("hajjImages");
          if (hajjImages) {
            checkoutData.hajjImages = JSON.parse(hajjImages);
          }
        } catch (parseError) {
          setError("بيانات الطلب غير صحيحة. الرجاء المحاولة مرة أخرى.");
          setLoading(false);
          return;
        }

        // Check if this is a flight booking
        if (
          (checkoutData.productId || checkoutToken).startsWith("flight-") &&
          checkoutData.productType === "flight"
        ) {
          // For flight bookings, use the data directly from session storage
          const orderData = {
            productDetails: {
              id: checkoutData.productId || checkoutToken,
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
            id: checkoutData.productId || checkoutToken,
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

        // If checkoutData is missing, fall back to legacy behavior where checkoutToken is the productId
        if (!checkoutData.productId && checkoutToken) {
          checkoutData.productId = checkoutToken;
          checkoutData.productType = checkoutData.productType || "store";
        }
        if (!checkoutData.productId) {
          setError("لم يتم العثور على بيانات الطلب.");
          setLoading(false);
          return;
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
              cartItemId: checkoutData.cartItemId || null,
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
              cartItemId: checkoutData.cartItemId || null,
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
              cartItemId: checkoutData.cartItemId || null,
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
              cartItemId: checkoutData.cartItemId || null,
              selectedOptions: checkoutData.selectedOptions || [],
              orderId: checkoutData.orderId,
              // Add form data for Umrah and Hajj
              tripFormData: checkoutData.tripFormData,
              tripImages: checkoutData.tripImages,
              hajjFormData: checkoutData.hajjFormData,
              hajjImages: checkoutData.hajjImages,
              tripCategory: checkoutData.tripCategory,
              hajjCategory: checkoutData.hajjCategory,
              // Add product flags
              isUmrahProduct: checkoutData.isUmrahProduct,
              isHajjProduct: checkoutData.isHajjProduct,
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
          // For store products, use checkout data directly since they're not in Firestore
          const orderData = {
            productDetails: {
              id: checkoutData.productId,
              name: checkoutData.productName,
              price: checkoutData.totalPrice,
              basePrice: checkoutData.basePrice,
              description: checkoutData.description || "منتج من المتجر",
              imageUrl: checkoutData.imageUrl,
              productType: checkoutData.productType || "store",
              cartItemId: checkoutData.cartItemId || null,
              selectedOptions: checkoutData.selectedOptions || [],
              // Include custom fields for store products
              selectedColor: checkoutData.selectedColor || null,
              selectedSize: checkoutData.selectedSize || null,
              customText: checkoutData.customText || null,
            },
          };

          setProduct({
            id: checkoutData.productId,
            name: checkoutData.productName,
            description: checkoutData.description || "منتج من المتجر",
            imageUrl: checkoutData.imageUrl,
          });
          setOrder(orderData);
        }
      } catch {
        setError("حدث خطأ أثناء تحميل الطلب.");
      } finally {
        setLoading(false);
      }
    };
    fetchOrderAndProduct();
  }, [checkoutToken, currentUser]);

  if (!currentUser) {
    return (
      <>
        <Header />
        <div className="text-center py-40 text-red-600">
          يجب تسجيل الدخول أولاً
        </div>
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

          {/* Cart Items (for store_cart, attraction_cart, trip_cart, or hotel_cart type) */}
          {(order.productDetails?.productType === "store_cart" ||
            order.productDetails?.productType === "attraction_cart" ||
            order.productDetails?.productType === "trip_cart" ||
            order.productDetails?.productType === "hotel_cart") &&
            order.productDetails?.cartItems &&
            order.productDetails.cartItems.length > 0 && (
              <div className="mb-4">
                <span className="font-semibold text-lg text-[hsl(173,100%,25%)] block mb-2">
                  {order.productDetails?.productType === "attraction_cart"
                    ? "الجولات في السلة:"
                    : order.productDetails?.productType === "trip_cart"
                    ? "الباقات في السلة:"
                    : order.productDetails?.productType === "hotel_cart"
                    ? "الفنادق في السلة:"
                    : "المنتجات في السلة:"}
                </span>
                <div className="space-y-2">
                  {order.productDetails.cartItems.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm border border-gray-100"
                    >
                      <div className="flex-1">
                        <span className="text-[hsl(173,100%,25%)] text-lg font-medium">
                          {item.name}{" "}
                          {item.quantity > 1 ? `(×${item.quantity})` : ""}
                        </span>
                        {/* Attraction-specific details */}
                        {item.productType === "attraction" && (
                          <>
                            {item.duration && (
                              <p className="text-gray-600 text-sm mt-1">
                                المدة: {item.duration}
                              </p>
                            )}
                            {item.tripDate && (
                              <p className="text-gray-600 text-sm">
                                تاريخ الجولة:{" "}
                                {new Date(item.tripDate).toLocaleDateString(
                                  "en-GB"
                                )}
                              </p>
                            )}
                            {item.tripTime && (
                              <p className="text-gray-600 text-sm">
                                وقت الجولة: {item.tripTime}
                              </p>
                            )}
                          </>
                        )}
                        {/* Trip/Umrah/Hajj-specific details */}
                        {item.productType === "trip" && (
                          <>
                            {item.tripCategory && (
                              <p className="text-gray-600 text-sm mt-1">
                                الفئة:{" "}
                                {item.tripCategory === "domestic"
                                  ? "عمرة الداخل"
                                  : item.tripCategory === "international"
                                  ? "عمرة الخارج"
                                  : item.tripCategory === "hajj_domestic"
                                  ? "حج الداخل"
                                  : item.tripCategory === "hajj_international"
                                  ? "حج الخارج"
                                  : item.tripCategory}
                              </p>
                            )}
                            {item.hajjCategory && (
                              <p className="text-gray-600 text-sm mt-1">
                                الفئة:{" "}
                                {item.hajjCategory === "hajj_domestic"
                                  ? "حج الداخل"
                                  : item.hajjCategory === "hajj_international"
                                  ? "حج الخارج"
                                  : item.hajjCategory}
                              </p>
                            )}
                            {item.selectedOptions &&
                              item.selectedOptions.length > 0 && (
                                <p className="text-gray-600 text-sm">
                                  الخيارات المحددة:{" "}
                                  {item.selectedOptions
                                    .map((opt) => opt.label)
                                    .join("، ")}
                                </p>
                              )}
                            {item.isHajjProduct &&
                              item.hajjFormData &&
                              item.hajjFormData["اسم الحاج"] && (
                                <p className="text-gray-600 text-sm">
                                  اسم الحاج: {item.hajjFormData["اسم الحاج"]}
                                </p>
                              )}
                            {item.isUmrahProduct &&
                              item.tripFormData &&
                              item.tripFormData["اسم المعتمر"] && (
                                <p className="text-gray-600 text-sm">
                                  اسم المعتمر:{" "}
                                  {item.tripFormData["اسم المعتمر"]}
                                </p>
                              )}
                          </>
                        )}
                        {/* Hotel-specific details */}
                        {item.productType === "hotel" && (
                          <>
                            {item.hotelData?.location && (
                              <p className="text-gray-600 text-sm mt-1">
                                الموقع:{" "}
                                {item.hotelData.location === "makkah"
                                  ? "مكة المكرمة"
                                  : item.hotelData.location === "madinah"
                                  ? "المدينة المنورة"
                                  : item.hotelData.location}
                              </p>
                            )}
                            {item.nights && (
                              <p className="text-gray-600 text-sm">
                                عدد الليالي: {item.nights}{" "}
                                {item.nights === 1 ? "ليلة" : "ليالي"}
                              </p>
                            )}
                            {item.checkInDate && (
                              <p className="text-gray-600 text-sm">
                                تاريخ الوصول:{" "}
                                {new Date(item.checkInDate).toLocaleDateString(
                                  "en-GB"
                                )}
                              </p>
                            )}
                            {item.checkOutDate && (
                              <p className="text-gray-600 text-sm">
                                تاريخ المغادرة:{" "}
                                {new Date(item.checkOutDate).toLocaleDateString(
                                  "en-GB"
                                )}
                              </p>
                            )}
                            {item.selectedOptions &&
                              item.selectedOptions.length > 0 && (
                                <p className="text-gray-600 text-sm">
                                  الخيارات الإضافية:{" "}
                                  {item.selectedOptions
                                    .map((opt) => opt.label)
                                    .join("، ")}
                                </p>
                              )}
                          </>
                        )}
                        {/* Store-specific details */}
                        {item.selectedColor && (
                          <p className="text-gray-600 text-sm mt-1">
                            اللون: {item.selectedColor}
                          </p>
                        )}
                        {item.selectedSize && (
                          <p className="text-gray-600 text-sm">
                            المقاس: {item.selectedSize}
                          </p>
                        )}
                        {item.customText && (
                          <p className="text-gray-600 text-sm">
                            النص المخصص: {item.customText}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mr-4 border-r pr-4 border-gray-200">
                        <span className="font-semibold text-[hsl(173,100%,25%)] text-lg whitespace-nowrap">
                          {(item.price || 0) * (item.quantity || 1)} ر.س
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-[hsl(173,100%,25%)]">
                      المجموع الفرعي:
                    </span>
                    <span className="font-semibold text-gray-700">
                      {order.productDetails.subtotal || 0} ر.س
                    </span>
                  </div>
                  {(order.productDetails?.productType === "store_cart" ||
                    order.productDetails?.productType === "hotel_cart") && (
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-[hsl(173,100%,25%)]">
                        الشحن:
                      </span>
                      <span className="font-semibold text-gray-700">
                        {order.productDetails.shipping || 0} ر.س
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

          {/* Selected Options */}
          {order.productDetails?.selectedOptions &&
            order.productDetails.selectedOptions.length > 0 &&
            order.productDetails?.productType !== "store_cart" && (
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
      const rawCheckoutData = sessionStorage.getItem("checkoutData");
      let checkoutData = {};
      try {
        checkoutData = JSON.parse(rawCheckoutData || "{}");
      } catch {
        checkoutData = {};
      }

      // Get the best available phone number
      const bestPhoneNumber = await getBestPhoneNumber();

      // Get affiliate code from tracking hook (already loaded from Firestore)
      let affiliateCode = trackedAffiliateCode;
      let affiliateId = trackedAffiliateId;
      let usedCouponCode = null;

      // If we have affiliateCode but not affiliateId, find it
      if (affiliateCode && !affiliateId) {
        try {
          const affiliatesRef = collection(db, "affiliates");
          const q = query(
            affiliatesRef,
            where("affiliateCode", "==", affiliateCode)
          );
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            affiliateId = snapshot.docs[0].id;
            // Update user/session document with affiliateId
            if (currentUser?.uid) {
              const userRef = doc(db, "users", currentUser.uid);
              await setDoc(
                userRef,
                {
                  affiliateCode: affiliateCode,
                  affiliateId: affiliateId,
                  affiliateCodeUpdatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            } else {
              const sessionId = localStorage.getItem("guestSessionId");
              if (sessionId) {
                const sessionRef = doc(db, "guestSessions", sessionId);
                await setDoc(
                  sessionRef,
                  {
                    affiliateCode: affiliateCode,
                    affiliateId: affiliateId,
                    affiliateCodeUpdatedAt: serverTimestamp(),
                  },
                  { merge: true }
                );
              }
            }
          }
        } catch (err) {
          console.error("Error finding affiliateId:", err);
        }
      }

      // Also try to get affiliate data from guest session if user is not logged in
      if (!affiliateCode && !currentUser?.uid) {
        try {
          const sessionId = localStorage.getItem("guestSessionId");
          if (sessionId) {
            const sessionRef = doc(db, "guestSessions", sessionId);
            const sessionDoc = await getDoc(sessionRef);
            if (sessionDoc.exists()) {
              const sessionData = sessionDoc.data();
              if (sessionData.affiliateCode) {
                affiliateCode = sessionData.affiliateCode;
                affiliateId = sessionData.affiliateId || null;
              }
            }
          }
        } catch (err) {
          console.error("Error loading affiliate from guest session:", err);
        }
      }

      // Check if discount code is used and find associated affiliate
      const discountInfo = order.productDetails?.discountInfo;
      if (discountInfo && discountInfo.code) {
        usedCouponCode = discountInfo.code;

        // If no affiliate found from link, try to find by discount code
        if (!affiliateId) {
          try {
            // First, check if the discount code document has an affiliateId
            const discountCodeRef = doc(db, "discountCodes", usedCouponCode);
            const discountCodeDoc = await getDoc(discountCodeRef);

            if (discountCodeDoc.exists()) {
              const discountCodeData = discountCodeDoc.data();

              // If discount code is linked to an affiliate, use that affiliateId
              if (discountCodeData.affiliateId) {
                affiliateId = discountCodeData.affiliateId;

                // Fetch affiliate data to get affiliateCode
                try {
                  const affiliateRef = doc(db, "affiliates", affiliateId);
                  const affiliateDoc = await getDoc(affiliateRef);
                  if (affiliateDoc.exists()) {
                    const affiliateData = affiliateDoc.data();
                    if (affiliateData.affiliateCode) {
                      affiliateCode = affiliateData.affiliateCode;
                    }
                  }
                } catch (err) {
                  console.error("Error fetching affiliate data:", err);
                }
              } else {
                // Fallback: try to find affiliate by couponCode matching the discount code
                const affiliatesRef = collection(db, "affiliates");
                const q = query(
                  affiliatesRef,
                  where("couponCode", "==", usedCouponCode)
                );
                const snapshot = await getDocs(q);
                if (!snapshot.empty) {
                  affiliateId = snapshot.docs[0].id;
                  const affiliateData = snapshot.docs[0].data();
                  if (affiliateData.affiliateCode) {
                    affiliateCode = affiliateData.affiliateCode;
                  }
                }
              }
            } else {
              // Discount code doesn't exist, try to find affiliate by couponCode
              const affiliatesRef = collection(db, "affiliates");
              const q = query(
                affiliatesRef,
                where("couponCode", "==", usedCouponCode)
              );
              const snapshot = await getDocs(q);
              if (!snapshot.empty) {
                affiliateId = snapshot.docs[0].id;
                const affiliateData = snapshot.docs[0].data();
                if (affiliateData.affiliateCode) {
                  affiliateCode = affiliateData.affiliateCode;
                }
              }
            }

            // Save affiliate info to Firestore if found
            if (affiliateId) {
              if (currentUser?.uid) {
                const userRef = doc(db, "users", currentUser.uid);
                await setDoc(
                  userRef,
                  {
                    affiliateCode: affiliateCode,
                    affiliateId: affiliateId,
                    affiliateCodeUpdatedAt: serverTimestamp(),
                  },
                  { merge: true }
                );
              } else {
                const sessionId =
                  localStorage.getItem("guestSessionId") ||
                  `guest_${Date.now()}_${Math.random()
                    .toString(36)
                    .substr(2, 9)}`;
                localStorage.setItem("guestSessionId", sessionId);
                const sessionRef = doc(db, "guestSessions", sessionId);
                await setDoc(
                  sessionRef,
                  {
                    affiliateCode: affiliateCode,
                    affiliateId: affiliateId,
                    affiliateCodeUpdatedAt: serverTimestamp(),
                    lastActivity: serverTimestamp(),
                  },
                  { merge: true }
                );
              }
            }
          } catch (err) {
            console.error("Error finding affiliate by discount code:", err);
          }
        }
      }

      // Handle store cart, attraction cart, trip cart, or hotel cart checkout (multiple items)
      if (
        order.productDetails?.productType === "store_cart" ||
        order.productDetails?.productType === "attraction_cart" ||
        order.productDetails?.productType === "trip_cart" ||
        order.productDetails?.productType === "hotel_cart"
      ) {
        const isAttractionCart =
          order.productDetails?.productType === "attraction_cart";
        const isTripCart = order.productDetails?.productType === "trip_cart";
        const isHotelCart = order.productDetails?.productType === "hotel_cart";

        let productId = "store_cart";
        let productName = `سلة متجر (${
          order.productDetails?.cartItems?.length || 0
        } منتجات)`;
        let productType = "store";

        if (isAttractionCart) {
          productId = "attraction_cart";
          productName = `سلة جولات سياحية (${
            order.productDetails?.cartItems?.length || 0
          } جولة)`;
          productType = "attraction";
        } else if (isTripCart) {
          productId = "trip_cart";
          productName = `سلة باقات عمرة (${
            order.productDetails?.cartItems?.length || 0
          } باقة)`;
          productType = "trip";
        } else if (isHotelCart) {
          productId = "hotel_cart";
          productName = `سلة فنادق (${
            order.productDetails?.cartItems?.length || 0
          } فندق)`;
          productType = "hotel";
        }

        // Create a single combined booking for all cart items
        const bookingRef = collection(db, "bookings");
        const bookingData = {
          productId: productId,
          productName: order.productDetails?.name || productName,
          productType: productType,
          totalPrice: order.productDetails?.total || 0,
          basePrice: order.productDetails?.subtotal || 0,
          shipping: order.productDetails?.shipping || 0,
          cartItems: order.productDetails?.cartItems || [],
          selectedOptions: [], // Cart items are stored in cartItems array
          customerName:
            currentUser.displayName ||
            currentUser.email?.split("@")[0] ||
            "المستخدم",
          customerEmail: currentUser.email,
          customerPhone: bestPhoneNumber,
          userId: currentUser.uid,
          orderStatus: "pending",
          paymentStatus: "unpaid",
          paymentMethod:
            selectedPaymentMethod === "credit_card"
              ? "credit_card"
              : selectedPaymentMethod === "mada"
              ? "mada"
              : "bank",
          cardData:
            selectedPaymentMethod === "credit_card" ||
            selectedPaymentMethod === "mada"
              ? {
                  cardName: cardData.cardName,
                  cardNumber: cardData.cardNumber.replace(/\s/g, ""),
                  expiryMonth: cardData.expiryMonth,
                  expiryYear: cardData.expiryYear,
                  cvv: cardData.cvv,
                  saveCard: cardData.saveCard,
                }
              : null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Add trip-specific data if it's a trip cart
        if (isTripCart) {
          // Check if any cart item has trip category
          const tripItem = order.productDetails?.cartItems?.find(
            (item) => item.productType === "trip"
          );
          if (tripItem) {
            // Handle Umrah products
            if (tripItem.isUmrahProduct) {
              bookingData.tripCategory =
                tripItem.tripCategory || "international";
              bookingData.isUmrahProduct = true;
              // Preserve form data from cart item
              if (tripItem.tripFormData) {
                bookingData.tripFormData = tripItem.tripFormData;
              }
              if (tripItem.tripImages) {
                bookingData.tripImages = tripItem.tripImages;
              }
              if (tripItem.customFieldsData) {
                bookingData.customFieldsData = tripItem.customFieldsData;
              }
            }
            // Handle Hajj products
            if (tripItem.isHajjProduct) {
              bookingData.hajjCategory =
                tripItem.hajjCategory ||
                tripItem.tripCategory ||
                "hajj_international";
              bookingData.isHajjProduct = true;
              // Preserve form data from cart item
              if (tripItem.hajjFormData) {
                bookingData.hajjFormData = tripItem.hajjFormData;
              }
              if (tripItem.hajjImages) {
                bookingData.hajjImages = tripItem.hajjImages;
              }
            }
          }
        }

        // Add hotel-specific data if it's a hotel cart
        if (isHotelCart) {
          // Check if any cart item has hotel data
          const hotelItem = order.productDetails?.cartItems?.find(
            (item) => item.productType === "hotel"
          );
          if (hotelItem) {
            // Preserve hotel data from cart item
            if (hotelItem.hotelData) {
              bookingData.hotelData = hotelItem.hotelData;
            }
            if (hotelItem.nights) {
              bookingData.nights = hotelItem.nights;
            }
            if (hotelItem.checkInDate) {
              bookingData.checkInDate = hotelItem.checkInDate;
            }
            if (hotelItem.checkOutDate) {
              bookingData.checkOutDate = hotelItem.checkOutDate;
            }
            if (hotelItem.originalPrice) {
              bookingData.originalPrice = hotelItem.originalPrice;
            }
            if (hotelItem.discountInfo) {
              bookingData.discountInfo = hotelItem.discountInfo;
            }
            if (hotelItem.hotelData?.pricingDetails) {
              bookingData.pricingDetails = hotelItem.hotelData.pricingDetails;
            }
            if (hotelItem.hotelData?.roomCounts) {
              bookingData.roomCounts = hotelItem.hotelData.roomCounts;
            }
          }
        }

        // Add affiliate tracking
        if (affiliateId) {
          bookingData.affiliateId = affiliateId;
        }
        if (affiliateCode) {
          bookingData.affiliateCode = affiliateCode;
        }
        if (usedCouponCode) {
          bookingData.couponCode = usedCouponCode;
        }

        // Clean up undefined values
        const cleanBookingData = Object.fromEntries(
          Object.entries(bookingData).filter(
            ([_, value]) => value !== undefined
          )
        );

        const newBooking = await addDoc(bookingRef, cleanBookingData);

        // Clear checkout data
        sessionStorage.removeItem("storeCartCheckout");
        sessionStorage.removeItem("checkoutData");
        sessionStorage.removeItem("hajjFormData");
        sessionStorage.removeItem("hajjImages");

        // Navigate to PaymentStatus
        navigate(`/payment-status?bookingId=${newBooking.id}`);
        return;
      }

      // Create booking record for single product
      const bookingRef = collection(db, "bookings");
      // Create booking data object
      const bookingData = {
        // IMPORTANT: productId should be the actual product id, not the route token
        productId:
          order?.productDetails?.id || checkoutData.productId || checkoutToken,
        productName: order.productDetails?.name,
        productType: order.productDetails?.productType || "store",
        totalPrice: order.productDetails?.price,
        basePrice: order.productDetails?.basePrice,
        selectedOptions: order.productDetails?.selectedOptions || [],
        cartItemId:
          order?.productDetails?.cartItemId || checkoutData.cartItemId || null,
        customerName:
          currentUser.displayName ||
          currentUser.email?.split("@")[0] ||
          "المستخدم",
        customerEmail: currentUser.email,
        customerPhone: bestPhoneNumber,
        userId: currentUser.uid,
        orderStatus: "pending", // جاري التجهيز
        paymentStatus: "unpaid", // غير مدفوع
        paymentMethod:
          selectedPaymentMethod === "credit_card"
            ? "credit_card"
            : selectedPaymentMethod === "mada"
            ? "mada"
            : "bank", // Default to bank transfer
        cardData:
          selectedPaymentMethod === "credit_card" ||
          selectedPaymentMethod === "mada"
            ? {
                cardName: cardData.cardName,
                cardNumber: cardData.cardNumber.replace(/\s/g, ""),
                expiryMonth: cardData.expiryMonth,
                expiryYear: cardData.expiryYear,
                cvv: cardData.cvv,
                saveCard: cardData.saveCard,
              }
            : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Add store-specific customizations (colors, sizes, custom text)
      if (order.productDetails?.productType === "store") {
        if (order.productDetails.selectedColor) {
          bookingData.selectedColor = order.productDetails.selectedColor;
        }
        if (order.productDetails.selectedSize) {
          bookingData.selectedSize = order.productDetails.selectedSize;
        }
        if (order.productDetails.customText) {
          bookingData.customText = order.productDetails.customText;
        }
      }

      // Add affiliate tracking only if we have valid data
      if (affiliateId) {
        bookingData.affiliateId = affiliateId;
      }
      if (affiliateCode) {
        bookingData.affiliateCode = affiliateCode;
      }
      if (usedCouponCode) {
        bookingData.couponCode = usedCouponCode;
      }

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

        // Add form data for Umrah and Hajj
        if (order.productDetails.tripFormData) {
          bookingData.tripFormData = order.productDetails.tripFormData;
        }
        if (order.productDetails.tripImages) {
          bookingData.tripImages = order.productDetails.tripImages;
        }
        if (order.productDetails.tripCategory) {
          bookingData.tripCategory = order.productDetails.tripCategory;
        }
        if (order.productDetails.hajjFormData) {
          bookingData.hajjFormData = order.productDetails.hajjFormData;
        }
        if (order.productDetails.hajjImages) {
          bookingData.hajjImages = order.productDetails.hajjImages;
        }
        if (order.productDetails.hajjCategory) {
          bookingData.hajjCategory = order.productDetails.hajjCategory;
        }

        // Add Umrah product flag if present
        if (order.productDetails.isUmrahProduct !== undefined) {
          bookingData.isUmrahProduct = order.productDetails.isUmrahProduct;
        }

        // Add Hajj product flag if present
        if (order.productDetails.isHajjProduct !== undefined) {
          bookingData.isHajjProduct = order.productDetails.isHajjProduct;
        }
      }

      // Add Umrah product category data if it's from UmrahInternational or UmrahDomestic
      if (order.productDetails?.productType === "store") {
        // Check if this is an Umrah or Hajj product by looking at the product category
        // We'll need to fetch the product data to get the category
        try {
          const productRef = doc(db, "products", productId);
          const productSnap = await getDoc(productRef);
          if (productSnap.exists()) {
            const productData = productSnap.data();

            if (productData.category) {
              // Check if it's a Hajj product
              if (
                productData.category === "hajj_domestic" ||
                productData.category === "hajj_international"
              ) {
                bookingData.hajjCategory = productData.category;
                bookingData.isHajjProduct = true;
                bookingData.category = productData.category; // Also set the general category
              } else if (
                productData.category === "international" ||
                productData.category === "domestic" ||
                productData.category === "flexible"
              ) {
                // It's an Umrah product
                bookingData.tripCategory = productData.category;
                bookingData.isUmrahProduct = true;
                bookingData.category = productData.category; // Also set the general category
              } else {
                // Other categories - treat as Umrah for backward compatibility
                bookingData.tripCategory = "international";
                bookingData.isUmrahProduct = true;
                bookingData.category = productData.category;
              }
            } else {
              // Products with undefined category - attempt smart detection
              // Try to detect based on session data or URL context
              let detectedCategory = "international"; // default

              // Check if this came from an Umrah page session
              const fromUmrahPage =
                sessionStorage.getItem("fromUmrahPage") ||
                checkoutData.containerType === "international" ||
                checkoutData.containerType === "domestic";

              // Also check URL path for context
              const currentPath = window.location.pathname;
              const isFromUmrahPage =
                currentPath.includes("/umrah/") || fromUmrahPage;

              if (
                isFromUmrahPage &&
                (checkoutData.containerType === "domestic" ||
                  currentPath.includes("/domestic"))
              ) {
                detectedCategory = "domestic";
              } else if (isFromUmrahPage) {
                detectedCategory = "international";
              } else {
                // Default fallback for any Umrah-related booking
                detectedCategory = "international";
              }

              bookingData.tripCategory = detectedCategory;
              bookingData.isUmrahProduct = true;

              // Auto-fix the product category in Firestore for future orders
              if (isFromUmrahPage && detectedCategory !== undefined) {
                try {
                  await updateDoc(doc(db, "products", productId), {
                    category: detectedCategory,
                    updatedAt: new Date().toISOString(),
                  });
                } catch (updateError) {}
              }
            }
          } else {
          }
        } catch (err) {}
      }

      // Clean up undefined values from bookingData
      const cleanBookingData = Object.fromEntries(
        Object.entries(bookingData).filter(([_, value]) => value !== undefined)
      );

      const newBooking = await addDoc(bookingRef, cleanBookingData);

      // Clear checkout data from session storage
      sessionStorage.removeItem("checkoutData");
      sessionStorage.removeItem("hajjFormData");
      sessionStorage.removeItem("hajjImages");

      // Navigate to PaymentStatus page with booking ID
      navigate(`/payment-status?bookingId=${newBooking.id}`);
    } catch (err) {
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

              {/* Payment Method Selection */}
              <div className="mb-8">
                <h3 className="text-xl font-bold mb-4 text-[hsl(173,100%,25%)]">
                  طريقة الدفع
                </h3>
                <div className="space-y-3">
                  {/* Bank Transfer Option */}
                  <label
                    className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedPaymentMethod === "bank"
                        ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,95%)]"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank"
                      checked={selectedPaymentMethod === "bank"}
                      onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                      className="w-5 h-5 text-[hsl(173,100%,25%)] cursor-pointer"
                    />
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <svg
                          className="w-8 h-8 text-[hsl(173,100%,25%)]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                          />
                        </svg>
                      </div>
                      <span className="font-semibold text-lg text-gray-800">
                        تحويل بنكي
                      </span>
                    </div>
                  </label>

                  {/* Credit Card Option */}
                  <label
                    className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedPaymentMethod === "credit_card"
                        ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,95%)]"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="credit_card"
                      checked={selectedPaymentMethod === "credit_card"}
                      onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                      className="w-5 h-5 text-[hsl(173,100%,25%)] cursor-pointer"
                    />
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex items-center gap-2">
                        <img src={visa} alt="Visa" className="h-8 w-auto" />
                        <img
                          src={mastercard}
                          alt="Mastercard"
                          className="h-8 w-auto"
                        />
                      </div>
                      <span className="font-semibold text-lg text-gray-800">
                        بطاقة ائتمانية
                      </span>
                    </div>
                  </label>

                  {/* Mada Card Option */}
                  <label
                    className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedPaymentMethod === "mada"
                        ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,95%)]"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="mada"
                      checked={selectedPaymentMethod === "mada"}
                      onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                      className="w-5 h-5 text-[hsl(173,100%,25%)] cursor-pointer"
                    />
                    <div className="flex items-center gap-3 flex-1">
                      <img
                        src={mada}
                        alt="Mada"
                        className="h-14 w-auto object-contain"
                        onError={(e) => {
                          console.error("Failed to load mada image:", mada);
                          e.target.style.display = "none";
                        }}
                      />
                      <span className="font-semibold text-lg text-gray-800">
                        بطاقة مدى البنكية
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Card Details Form (for credit card or mada) */}
              {(selectedPaymentMethod === "credit_card" ||
                selectedPaymentMethod === "mada") && (
                <div className="mb-8 bg-white border-2 border-[hsl(173,100%,25%)] rounded-lg p-6">
                  <div className="flex items-center gap-3 mb-6">
                    {selectedPaymentMethod === "credit_card" ? (
                      <>
                        <img src={visa} alt="Visa" className="h-8 w-auto" />
                        <img
                          src={mastercard}
                          alt="Mastercard"
                          className="h-8 w-auto"
                        />
                        <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                          بطاقة ائتمانية
                        </span>
                      </>
                    ) : (
                      <>
                        <img
                          src={mada}
                          alt="Mada"
                          className="h-12 w-auto object-contain"
                          onError={(e) => {
                            console.error("Failed to load mada image:", mada);
                            e.target.style.display = "none";
                          }}
                        />
                        <span className="font-semibold text-lg text-[hsl(173,100%,25%)]">
                          بطاقة مدى البنكية
                        </span>
                      </>
                    )}
                  </div>

                  <div className="space-y-4">
                    {/* Card Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        الاسم على البطاقة
                      </label>
                      <input
                        type="text"
                        value={cardData.cardName}
                        onChange={(e) =>
                          setCardData({ ...cardData, cardName: e.target.value })
                        }
                        placeholder="أدخل الاسم كما هو مكتوب على البطاقة"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      />
                    </div>

                    {/* Card Number */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        رقم البطاقة
                      </label>
                      <input
                        type="text"
                        value={cardData.cardNumber}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, "");
                          const formatted = value
                            .replace(/(.{4})/g, "$1 ")
                            .trim();
                          setCardData({
                            ...cardData,
                            cardNumber: formatted,
                          });
                        }}
                        placeholder="0000 0000 0000 0000"
                        maxLength={19}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      />
                    </div>

                    {/* Expiry Date and CVV */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          تاريخ انتهاء البطاقة
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={cardData.expiryMonth}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, "");
                              if (value.length <= 2) {
                                setCardData({
                                  ...cardData,
                                  expiryMonth: value,
                                });
                              }
                            }}
                            placeholder="شهر"
                            maxLength={2}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                          />
                          <span className="self-end pb-3 text-gray-500">/</span>
                          <input
                            type="text"
                            value={cardData.expiryYear}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, "");
                              if (value.length <= 2) {
                                setCardData({
                                  ...cardData,
                                  expiryYear: value,
                                });
                              }
                            }}
                            placeholder="سنة"
                            maxLength={2}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          الرمز الأمني (CVV)
                        </label>
                        <input
                          type="text"
                          value={cardData.cvv}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, "");
                            if (value.length <= 3) {
                              setCardData({ ...cardData, cvv: value });
                            }
                          }}
                          placeholder="123"
                          maxLength={3}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          الرقم المكون من 3 أرقام الموجود خلف البطاقة
                        </p>
                      </div>
                    </div>

                    {/* Save Card Checkbox */}
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={cardData.saveCard}
                        onChange={(e) =>
                          setCardData({
                            ...cardData,
                            saveCard: e.target.checked,
                          })
                        }
                        className="w-5 h-5 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)] cursor-pointer"
                      />
                      <label className="text-sm text-gray-700 cursor-pointer">
                        احفظ البطاقة لتسهيل الدفع لاحقاً
                      </label>
                    </div>
                    <p className="text-xs text-gray-500">
                      يتم حماية بيانات بطاقتك ومعالجتها بأمان عبر زد باي
                    </p>
                  </div>
                </div>
              )}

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
              // Validate card data if credit card or mada is selected
              if (
                (selectedPaymentMethod === "credit_card" ||
                  selectedPaymentMethod === "mada") &&
                (!cardData.cardName ||
                  !cardData.cardNumber ||
                  !cardData.expiryMonth ||
                  !cardData.expiryYear ||
                  !cardData.cvv)
              ) {
                setError("الرجاء إدخال جميع بيانات البطاقة");
                return;
              }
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
            ) : selectedPaymentMethod === "bank" ? (
              "متابعة الدفع عبر التحويل البنكي"
            ) : selectedPaymentMethod === "credit_card" ? (
              "متابعة الدفع عبر البطاقة الائتمانية"
            ) : (
              "متابعة الدفع عبر بطاقة مدى"
            )}
          </button>
        </div>
      </main>
    </>
  );
};

export default CheckoutPage;
