import React, { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSearchParams } from "react-router-dom";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../services/notificationService";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { FaCheck, FaTrash, FaBell } from "react-icons/fa";

const NotificationsPage = () => {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all, unread, read
  const [productInfo, setProductInfo] = useState({}); // Store product info for each notification
  const [highlightedNotificationId, setHighlightedNotificationId] =
    useState(null);
  const notificationRefs = useRef({});

  const loadNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const data = await getUserNotifications(currentUser.uid, 100);
      setNotifications(data);
    } catch (error) {
      console.error("Error loading notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      loadNotifications();
    }
  }, [currentUser, filter, loadNotifications]);

  // Handle scrolling to and highlighting the selected notification
  // This works both when navigating to the page and when already on the page
  useEffect(() => {
    const currentNotificationId = searchParams.get("notificationId");
    if (!currentNotificationId || notifications.length === 0 || loading) {
      return;
    }

    const scrollToNotification = () => {
      // Find the notification in the full list
      const targetNotification = notifications.find(
        (n) => n.id === currentNotificationId
      );

      if (!targetNotification) {
        return;
      }

      // Recalculate filtered list in case filter changed
      const filteredList =
        filter === "all"
          ? notifications
          : filter === "unread"
          ? notifications.filter((n) => !n.read)
          : notifications.filter((n) => n.read);

      // Check if notification is in filtered list
      const isInFilteredList = filteredList.some(
        (n) => n.id === currentNotificationId
      );

      // Adjust filter if needed to show the notification
      if (!isInFilteredList) {
        if (filter === "read" && !targetNotification.read) {
          setFilter("all");
          // Wait for filter to apply, then retry
          setTimeout(() => scrollToNotification(), 200);
          return;
        } else if (filter === "unread" && targetNotification.read) {
          setFilter("all");
          // Wait for filter to apply, then retry
          setTimeout(() => scrollToNotification(), 200);
          return;
        }
      }

      // Mark as read if unread
      if (!targetNotification.read) {
        handleMarkAsRead(currentNotificationId);
      }

      // Highlight and scroll to notification
      const scrollTimeout = setTimeout(
        () => {
          const element = notificationRefs.current[currentNotificationId];
          if (element) {
            setHighlightedNotificationId(currentNotificationId);
            element.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });

            // Remove highlight after 3 seconds and clean URL
            setTimeout(() => {
              setHighlightedNotificationId(null);
              setSearchParams((prev) => {
                const newParams = new URLSearchParams(prev);
                newParams.delete("notificationId");
                return newParams;
              });
            }, 3000);
          } else {
            // Element not found yet, retry after a short delay
            setTimeout(() => scrollToNotification(), 200);
          }
        },
        isInFilteredList ? 100 : 400
      ); // Shorter delay if already visible

      return () => clearTimeout(scrollTimeout);
    };

    scrollToNotification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, notifications, loading, filter]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
      alert("فشل تحديث حالة الإشعار");
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!currentUser) return;
    try {
      await markAllNotificationsAsRead(currentUser.uid);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      alert("تم تحديد جميع الإشعارات كمقروءة");
    } catch (error) {
      console.error("Error marking all as read:", error);
      alert("فشل تحديث الإشعارات");
    }
  };

  const handleDelete = async (notificationId) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الإشعار؟")) return;

    try {
      await deleteNotification(notificationId);
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    } catch (error) {
      console.error("Error deleting notification:", error);
      alert("فشل حذف الإشعار");
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Function to fetch product information from cartId
  const fetchProductInfo = useCallback(
    async (cartId, sourceCollection = "bookings") => {
      if (!cartId || productInfo[cartId]) return; // Already fetched or no cartId

      try {
        const cartRef = doc(db, sourceCollection, cartId);
        const cartSnap = await getDoc(cartRef);

        if (cartSnap.exists()) {
          const cartData = cartSnap.data();
          let productName = null;

          // Try to get product name from various sources
          productName =
            cartData.productName ||
            cartData.name ||
            cartData.attractionName ||
            cartData.hotelData?.name ||
            cartData.productDetails?.name ||
            cartData.tripFormData?.["اسم المنتج"] ||
            null;

          // Handle flight bookings
          if (
            (cartData.productType === "flight" ||
              cartData.productType === "flight_search") &&
            cartData.flightDetails
          ) {
            const flight = cartData.flightDetails;
            const from = flight.from || "غير محدد";
            const to = flight.to || "غير محدد";
            const tripType =
              flight.tripType === "roundTrip" ? "ذهاب وعودة" : "ذهاب فقط";
            productName = `رحلة طيران: ${from} - ${to} (${tripType})`;
          }

          // If no productName but we have productId, fetch from products collection
          if (!productName && cartData.productId) {
            try {
              const productRef = doc(db, "products", cartData.productId);
              const productSnap = await getDoc(productRef);
              if (productSnap.exists()) {
                const productData = productSnap.data();
                productName =
                  productData.name || productData.title || productName;
              }
            } catch (err) {
              console.error("Error fetching product:", err);
            }
          }

          setProductInfo((prev) => ({
            ...prev,
            [cartId]: productName || "منتج غير محدد",
          }));
        }
      } catch (error) {
        console.error("Error fetching product info:", error);
        setProductInfo((prev) => ({
          ...prev,
          [cartId]: "غير متاح",
        }));
      }
    },
    [productInfo]
  );

  // Function to render message with clickable links and remove duplicates
  const renderMessageWithLinks = (message, notification) => {
    if (!message) return null;

    // Extract all URLs from the message
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = message.match(urlRegex) || [];

    // Remove duplicate URLs
    const uniqueUrls = [...new Set(urls)];

    // Extract bookingId from URLs if it's a payment-status link
    const paymentLink = uniqueUrls.find((url) =>
      url.includes("/payment-status")
    );
    const bookingIdMatch = paymentLink?.match(/bookingId=([^&\s]+)/);
    const bookingId = bookingIdMatch ? bookingIdMatch[1] : null;

    // Get cartId and productName from metadata
    const cartId = notification?.metadata?.cartId;
    const sourceCollection =
      notification?.metadata?.sourceCollection || "bookings";
    const productNameFromMetadata = notification?.metadata?.productName;

    // Use productName from metadata if available, otherwise fetch from Firestore
    let productName = productNameFromMetadata;

    if (!productName && cartId) {
      productName = productInfo[cartId];
      // Fetch product info if we have cartId and haven't fetched it yet
      if (!productInfo[cartId]) {
        fetchProductInfo(cartId, sourceCollection);
      }
    }

    // Clean message: Remove duplicate payment link text patterns but preserve the actual message content
    let cleanMessage = message;

    // Only remove the duplicate "لإكمال عملية الشراء" section if it appears twice
    // Check if the message contains the payment link text pattern
    const paymentLinkPattern =
      /لإكمال عملية الشراء[،:]\s*يرجى الضغط على الرابط التالي[:\s]*/gi;
    const matches = cleanMessage.match(paymentLinkPattern);

    // If the pattern appears more than once, remove duplicates but keep the message content
    if (matches && matches.length > 1) {
      // Split by the pattern and keep the first occurrence with its content
      const parts = cleanMessage.split(paymentLinkPattern);
      if (parts.length > 1) {
        // Keep the first part (the actual message) and the first occurrence of the link section
        cleanMessage = parts[0].trim();
        // Add the payment link section only once at the end if there's a URL
        if (paymentLink) {
          cleanMessage += `\n\nلإكمال عملية الشراء، يرجى الضغط على الرابط التالي:\n${paymentLink}`;
        }
      }
    } else {
      // If pattern appears once or not at all, just clean up trailing "Go Umrah" text
      cleanMessage = cleanMessage.replace(/Go\s+Umrah[^\n]*$/gi, "").trim();
      cleanMessage = cleanMessage.replace(/جو\s+عمرة[^\n]*$/gi, "").trim();
      cleanMessage = cleanMessage.replace(/-\s*جو\s+عمرة[^\n]*$/gi, "").trim();
    }

    // Clean up extra newlines (more than 2 consecutive)
    cleanMessage = cleanMessage.replace(/\n{3,}/g, "\n\n").trim();
    // Clean up multiple spaces (but preserve intentional spacing)
    cleanMessage = cleanMessage.replace(/[ \t]{3,}/g, "  ");

    return (
      <div className="space-y-3">
        <p className="text-gray-700 whitespace-pre-line">{cleanMessage}</p>
        {productName && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-gray-600 mb-1">
              <span className="font-semibold">المنتج:</span> {productName}
            </p>
          </div>
        )}
        {bookingId && (
          <a
            href={`/payment-status?bookingId=${bookingId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors cursor-pointer text-center font-semibold"
          >
            إكمال عملية الشراء
          </a>
        )}
      </div>
    );
  };

  const filteredNotifications =
    filter === "all"
      ? notifications
      : filter === "unread"
      ? notifications.filter((n) => !n.read)
      : notifications.filter((n) => n.read);

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              يرجى تسجيل الدخول
            </h2>
            <p className="text-gray-600">يجب تسجيل الدخول لعرض الإشعارات</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <div className="flex-1 container mx-auto px-4 py-8 mt-16">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <FaBell className="text-2xl text-[hsl(173,100%,25%)]" />
                <h1 className="text-2xl font-bold text-gray-800">الإشعارات</h1>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
                >
                  <FaCheck />
                  <span>تحديد الكل كمقروء</span>
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 border-b border-gray-200">
              <button
                onClick={() => setFilter("all")}
                className={`px-4 py-2 font-medium transition-colors cursor-pointer ${
                  filter === "all"
                    ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                الكل ({notifications.length})
              </button>
              <button
                onClick={() => setFilter("unread")}
                className={`px-4 py-2 font-medium transition-colors cursor-pointer ${
                  filter === "unread"
                    ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                غير مقروء ({unreadCount})
              </button>
              <button
                onClick={() => setFilter("read")}
                className={`px-4 py-2 font-medium transition-colors cursor-pointer ${
                  filter === "read"
                    ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                مقروء ({notifications.length - unreadCount})
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)] mx-auto"></div>
                <p className="mt-4 text-gray-600">جاري التحميل...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <FaBell className="text-4xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">
                  {filter === "unread"
                    ? "لا توجد إشعارات غير مقروءة"
                    : filter === "read"
                    ? "لا توجد إشعارات مقروءة"
                    : "لا توجد إشعارات"}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    ref={(el) => {
                      if (el) notificationRefs.current[notification.id] = el;
                    }}
                    className={`p-6 hover:bg-gray-50 transition-all duration-300 ${
                      !notification.read ? "bg-blue-50" : ""
                    } ${
                      highlightedNotificationId === notification.id
                        ? "ring-4 ring-[hsl(173,100%,25%)] ring-opacity-50 bg-yellow-50 shadow-lg"
                        : ""
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-3 h-3 rounded-full mt-2 flex-shrink-0 ${
                          !notification.read ? "bg-blue-500" : "bg-gray-300"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-semibold text-lg text-gray-900">
                            {notification.title}
                          </h3>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {!notification.read && (
                              <button
                                onClick={() =>
                                  handleMarkAsRead(notification.id)
                                }
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors cursor-pointer"
                                title="تحديد كمقروء"
                              >
                                <FaCheck />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(notification.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="حذف"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                        <div className="mb-3">
                          {renderMessageWithLinks(
                            notification.message,
                            notification
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500">
                            {formatDate(notification.createdAt)}
                          </span>
                          {notification.type && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                              {notification.type === "reminder"
                                ? "تذكير"
                                : notification.type === "order"
                                ? "طلب"
                                : "نظام"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default NotificationsPage;
