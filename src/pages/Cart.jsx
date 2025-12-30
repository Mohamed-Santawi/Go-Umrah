import React from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";
import { FaTrashAlt } from "react-icons/fa";

const Cart = () => {
  const { cartItems, removeFromCart, updateQuantity, total, pendingOrders } = useCart();
  const { currentUser } = useAuth();
  const { convertPrice, getCurrencySymbol } = useCurrency();
  const navigate = useNavigate();

  const getCartKey = (item) => (item?.cartItemId ? `cart:${item.cartItemId}` : null);
  const getProductKey = (item) => `product:${item.id}-${item.productType}`;

  const getPendingOrdersForItem = (item) => {
    const cartKey = getCartKey(item);
    // If this cart line has a cartItemId, ONLY match by cartItemId.
    // This avoids false matches with older bookings that don't store cartItemId.
    if (cartKey) return pendingOrders[cartKey] || [];

    // Backward-compatible fallback: if there is only ONE cart item with this product key,
    // allow using product-based matching (avoids false collisions when duplicates exist).
    const productKey = getProductKey(item);
    const sameProductCount = cartItems.reduce((count, it) => {
      return getProductKey(it) === productKey ? count + 1 : count;
    }, 0);
    if (sameProductCount === 1 && pendingOrders[productKey]?.length) {
      return pendingOrders[productKey];
    }
    return [];
  };

  // Format price to show decimals when needed
  const formatPrice = (price) => {
    if (typeof price !== "number") return price;
    if (price % 1 !== 0) {
      return price.toFixed(2);
    }
    return price.toString();
  };

  const subtotal = total;
  // Calculate shipping: sum of shipping prices from all cart items (NOT affected by discounts)
  // Shipping is calculated per item quantity, or use default 20 if not specified
  // Attraction items don't have shipping
  const shipping = cartItems.reduce((sum, item) => {
    // Attraction, trip, and hotel items don't have shipping
    if (
      item.productType === "attraction" ||
      item.productType === "trip" ||
      item.productType === "hotel"
    ) {
      return sum;
    }
    // Check if shippingPrice exists and is a valid number
    let itemShipping = 20; // Default 20 if not specified
    if (
      item.shippingPrice !== undefined &&
      item.shippingPrice !== null &&
      item.shippingPrice !== ""
    ) {
      const parsedShipping = Number(item.shippingPrice);
      if (!isNaN(parsedShipping) && parsedShipping >= 0) {
        itemShipping = parsedShipping;
      }
    }
    const quantity = item.quantity || 1;
    // Shipping price per item, multiplied by quantity (NOT affected by product discounts)
    return sum + itemShipping * quantity;
  }, 0);
  const finalTotal = subtotal + shipping;

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 pt-16 md:pt-20 py-8 sm:py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8">
            سلة المشتريات
          </h1>

          {cartItems.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-lg shadow-md p-6">
              <p className="text-lg text-gray-700 mb-4">سلة المشتريات فارغة.</p>
              <Link
                to="/store"
                className="inline-block bg-[#0c8a4d] text-white px-6 py-3 rounded-md hover:bg-[#0a6e3d] transition-colors duration-300"
              >
                تصفح المتجر
              </Link>
            </div>
          ) : (
            <div className="lg:flex lg:space-x-8 lg:space-x-reverse">
              {/* Cart Items List */}
              <div className="lg:w-2/3 bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl sm:text-2xl font-semibold mb-6">
                  المنتجات في السلة
                </h2>
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.cartItemId || item.id}
                      className="flex items-center border-b border-gray-200 pb-4 last:border-b-0 last:pb-0"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-md ml-4 flex-shrink-0"
                      />
                      <div className="flex-1 mr-4">
                        <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-1">
                          {item.name}
                        </h3>
                        {/* Show pending payment message if order exists */}
                        {(() => {
                          const itemPendingOrders = getPendingOrdersForItem(item);

                          // Pick the most recently updated pending order (fallback: first)
                          const matchingPendingOrder =
                            itemPendingOrders
                              .slice()
                              .sort((a, b) => {
                                const aT = new Date(a.updatedAt || a.createdAt || 0).getTime();
                                const bT = new Date(b.updatedAt || b.createdAt || 0).getTime();
                                return bT - aT;
                              })[0] || null;

                          if (matchingPendingOrder) {
                            return (
                              <div className="mt-2 mb-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                <p className="text-sm text-yellow-800 flex items-center gap-2">
                                  <span className="text-yellow-600">⏳</span>
                                  <span>
                                    {matchingPendingOrder.paymentStatus === "pending_review"
                                      ? "تم إرسال طلب الدفع. سيتم مراجعة الحوالة من قبل الإدارة وتحديث حالة الطلب."
                                      : matchingPendingOrder.paymentStatus === "unpaid"
                                      ? "لديك طلب دفع غير مكتمل. اضغط متابعة الدفع لإرسال الحوالة."
                                      : "الطلب قيد المراجعة من قبل الإدارة."}
                                  </span>
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {(matchingPendingOrder.paymentStatus === "unpaid" ||
                                    matchingPendingOrder.paymentStatus === "pending_review") && (
                                    <button
                                      onClick={() =>
                                        navigate(
                                          `/payment-status?bookingId=${matchingPendingOrder.orderId}`
                                        )
                                      }
                                      className="px-3 py-2 bg-[hsl(173,100%,25%)] text-white rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors text-sm font-semibold"
                                    >
                                      {matchingPendingOrder.paymentStatus === "unpaid"
                                        ? "متابعة الدفع"
                                        : "عرض حالة الطلب"}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}
                        {/* Attraction-specific details */}
                        {item.productType === "attraction" && (
                          <>
                            {item.duration && (
                              <p className="text-gray-600 text-sm">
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
                              <p className="text-gray-600 text-sm">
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
                              <p className="text-gray-600 text-sm">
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
                              <p className="text-gray-600 text-sm">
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
                          <p className="text-gray-600 text-sm">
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
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.cartItemId || item.id,
                                (item.quantity || 1) - 1
                              )
                            }
                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100"
                          >
                            -
                          </button>
                          <p className="text-gray-600 text-sm sm:text-base min-w-[2rem] text-center">
                            {item.quantity || 1}
                          </p>
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.cartItemId || item.id,
                                (item.quantity || 1) + 1
                              )
                            }
                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100"
                          >
                            +
                          </button>
                        </div>
                        <p className="text-[#0c8a4d] font-bold text-base sm:text-lg mt-2">
                          {convertPrice(
                            (item.price || 0) * (item.quantity || 1)
                          )}{" "}
                          {getCurrencySymbol()}
                        </p>
                        {/* Individual checkout button for each item */}
                        {(() => {
                          const itemPendingOrders = getPendingOrdersForItem(item);
                          const hasPendingOrder = itemPendingOrders.length > 0;

                          if (hasPendingOrder) {
                            // If there's an unpaid booking, allow continuing to PaymentStatus instead of blocking
                            const latest =
                              itemPendingOrders
                                .slice()
                                .sort((a, b) => {
                                  const aT = new Date(a.updatedAt || a.createdAt || 0).getTime();
                                  const bT = new Date(b.updatedAt || b.createdAt || 0).getTime();
                                  return bT - aT;
                                })[0] || null;

                            if (latest?.paymentStatus === "unpaid") {
                              return (
                                <button
                                  onClick={() =>
                                    navigate(`/payment-status?bookingId=${latest.orderId}`)
                                  }
                                  className="mt-3 w-full sm:w-auto px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors duration-300 text-sm sm:text-base font-semibold"
                                >
                                  متابعة الدفع
                                </button>
                              );
                            }

                            return (
                              <button
                                onClick={() => {
                                  if (latest?.orderId) {
                                    navigate(`/payment-status?bookingId=${latest.orderId}`);
                                  }
                                }}
                                className="mt-3 w-full sm:w-auto px-4 py-2 bg-gray-400 text-white rounded-md hover:bg-gray-500 transition-colors text-sm sm:text-base font-semibold"
                              >
                                عرض حالة الطلب
                              </button>
                            );
                          }

                          return (
                            <button
                              onClick={() => {
                                // Check if user is logged in
                                if (!currentUser) {
                                  alert("يجب تسجيل الدخول أولاً لإتمام عملية الشراء");
                                  navigate("/login");
                                  return;
                                }

                            // Calculate shipping for this item only
                            let itemShipping = 0;
                            if (
                              item.productType !== "attraction" &&
                              item.productType !== "trip" &&
                              item.productType !== "hotel"
                            ) {
                              if (
                                item.shippingPrice !== undefined &&
                                item.shippingPrice !== null &&
                                item.shippingPrice !== ""
                              ) {
                                const parsedShipping = Number(item.shippingPrice);
                                if (!isNaN(parsedShipping) && parsedShipping >= 0) {
                                  itemShipping = parsedShipping;
                                } else {
                                  itemShipping = 20; // Default
                                }
                              } else {
                                itemShipping = 20; // Default
                              }
                              itemShipping = itemShipping * (item.quantity || 1);
                            }

                            const itemSubtotal = (item.price || 0) * (item.quantity || 1);
                            const itemTotal = itemSubtotal + itemShipping;

                            // Prepare checkout data for this single item
                            const checkoutData = {
                              cartItemId: item.cartItemId || null,
                              productId: item.id,
                              productName: item.name,
                              productType: item.productType,
                              totalPrice: itemTotal,
                              basePrice: item.basePrice || item.price || 0,
                              description: item.description || "",
                              imageUrl: item.image || "",
                              selectedOptions: item.selectedOptions || [],
                              // Store-specific fields
                              selectedColor: item.selectedColor || null,
                              selectedSize: item.selectedSize || null,
                              customText: item.customText || null,
                              // Attraction-specific fields
                              duration: item.duration || null,
                              features: item.features || [],
                              tripDate: item.tripDate || "",
                              tripTime: item.tripTime || "",
                              // Trip/Umrah/Hajj-specific fields
                              tripCategory: item.tripCategory || null,
                              hajjCategory: item.hajjCategory || null,
                              tripFormData: item.tripFormData || null,
                              tripImages: item.tripImages || null,
                              hajjFormData: item.hajjFormData || null,
                              hajjImages: item.hajjImages || null,
                              isUmrahProduct: item.isUmrahProduct || false,
                              isHajjProduct: item.isHajjProduct || false,
                              // Hotel-specific fields
                              nights: item.nights || null,
                              checkInDate: item.checkInDate || null,
                              checkOutDate: item.checkOutDate || null,
                              hotelData: item.hotelData || null,
                              originalPrice: item.originalPrice || null,
                              discountInfo: item.discountInfo || null,
                              quantity: item.quantity || 1,
                              shipping: itemShipping,
                            };

                            // Save to sessionStorage for CheckoutPage
                            sessionStorage.setItem("checkoutData", JSON.stringify(checkoutData));

                                // Navigate to checkout for this specific item
                                navigate(
                                  `/checkout/${encodeURIComponent(
                                    item.cartItemId || item.id
                                  )}`
                                );
                              }}
                              className="mt-3 w-full sm:w-auto px-4 py-2 bg-[#0c8a4d] text-white rounded-md hover:bg-[#0a6e3d] transition-colors duration-300 text-sm sm:text-base font-semibold"
                            >
                              المتابعة للدفع
                            </button>
                          );
                        })()}
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() =>
                            removeFromCart(item.cartItemId || item.id)
                          }
                          className="text-red-500 hover:text-red-700 transition-colors duration-300 p-2"
                          title="حذف المنتج"
                        >
                          <FaTrashAlt className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 text-center">
                  <Link
                    to="/store"
                    className="inline-block text-[#0c8a4d] hover:text-[#0a6e3d] transition-colors duration-300 text-base sm:text-lg"
                  >
                    &larr; متابعة التسوق
                  </Link>
                </div>
              </div>

              {/* Cart Summary */}
              <div className="lg:w-1/3 mt-8 lg:mt-0 bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl sm:text-2xl font-semibold mb-6">
                  ملخص السلة
                </h2>
                <div className="space-y-3 text-gray-700 text-base sm:text-lg">
                  <div className="flex justify-between">
                    <span>المجموع الفرعي:</span>
                    <span>{convertPrice(subtotal)} {getCurrencySymbol()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>الشحن:</span>
                    <span>{convertPrice(shipping)} {getCurrencySymbol()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg sm:text-xl border-t border-gray-200 pt-3 mt-3">
                    <span>الإجمالي:</span>
                    <span>{convertPrice(finalTotal)} {getCurrencySymbol()}</span>
                  </div>
                </div>
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800 text-center">
                    💡 يمكنك الدفع لكل منتج على حدة باستخدام زر "المتابعة للدفع" الموجود بجانب كل منتج
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
};

export default Cart;
