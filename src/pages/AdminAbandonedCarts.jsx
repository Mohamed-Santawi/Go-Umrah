import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import {
  fetchUserProfile,
  getPhoneNumber,
  getCustomerName,
  getCustomerEmail,
} from "../utils/userProfileUtils";
import {
  FaChevronDown,
  FaChevronUp,
  FaBell,
  FaSms,
  FaWhatsapp,
  FaEnvelope,
  FaSearch,
  FaFilter,
  FaDownload,
  FaCog,
  FaTrash,
  FaShoppingCart,
  FaMoneyBillWave,
} from "react-icons/fa";

const AdminAbandonedCarts = () => {
  const [abandonedCarts, setAbandonedCarts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [reminderDropdowns, setReminderDropdowns] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [cartProducts, setCartProducts] = useState({}); // Store products for each cart
  const [productsLoading, setProductsLoading] = useState({}); // Track loading state
  const [sendingSMS, setSendingSMS] = useState(false); // Track SMS sending state
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedCart, setSelectedCart] = useState(null);
  const [customMessage, setCustomMessage] = useState("");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showBulkReminderModal, setShowBulkReminderModal] = useState(false);
  const [filters, setFilters] = useState({
    minPrice: "",
    maxPrice: "",
    startDate: "",
    endDate: "",
    abandonmentStep: "",
  });
  const [bulkReminderCriteria, setBulkReminderCriteria] = useState({
    minPrice: 5000,
    method: "notification",
  });
  const [sendingBulkReminders, setSendingBulkReminders] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
        return;
      }

      // Check page-specific permission
      const hasPagePermission = await checkPagePermission(user, location.pathname);
      if (!hasPagePermission) {
        navigate("/admin/dashboard");
        return;
      }

      // User has permission, fetch data
      fetchAbandonedCarts();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".reminder-dropdown-container")) {
        setReminderDropdowns(new Set());
      }
      if (!event.target.closest(".filter-dropdown-container")) {
        setShowFilterDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchAbandonedCarts = async () => {
    try {
      setLoading(true);
      setError("");

      // Fetch from all collections that might contain abandoned carts
      const collections = [
        { name: "bookings", collection: collection(db, "bookings") },
        {
          name: "transportationBookings",
          collection: collection(db, "transportationBookings"),
        },
        {
          name: "storeCarts",
          collection: collection(db, "storeCarts"),
        },
      ];

      // Fetch all data from all collections
      const allDataPromises = collections.map(async (col) => {
        try {
          const snapshot = await getDocs(col.collection);
          return snapshot.docs.map((doc) => ({
            id: doc.id,
            collectionName: col.name,
            ...doc.data(),
          }));
        } catch (err) {
          console.error(`Error fetching from ${col.name}:`, err);
          return [];
        }
      });

      const allDataArrays = await Promise.all(allDataPromises);
      const allBookings = allDataArrays.flat();

      // Filter for abandoned carts:
      // For storeCarts: Always include (they're automatically abandoned until converted to bookings)
      // For bookings: Filter by payment status
      let cartsData = allBookings.filter((booking) => {
        // Store carts are always abandoned until converted to bookings
        if (booking.collectionName === "storeCarts") {
          return true;
        }

        // For regular bookings, filter by payment status
        const paymentStatus = booking.paymentStatus;
        const hasReceipt = Boolean(booking.receiptImage);

        // Include if:
        // - paymentStatus is "unpaid" or undefined/null
        // - AND doesn't have a receipt image (not submitted yet)
        // - AND paymentStatus is not "paid" or "pending_review"
        return (
          (!paymentStatus || paymentStatus === "unpaid") &&
          !hasReceipt &&
          paymentStatus !== "paid" &&
          paymentStatus !== "pending_review"
        );
      });

      // Enrich carts with phone numbers (priority: payment form > registration)
      cartsData = await Promise.all(
        cartsData.map(async (cart) => {
          let phoneNumber = null;
          let customerName = null;
          let customerEmail = null;

          // Priority 1: Get phone from booking/payment form data
          phoneNumber = getPhoneNumber(cart);
          customerName = getCustomerName(cart);
          customerEmail = getCustomerEmail(cart);

          // Priority 2: Fallback to user profile (registration) if not found in form
          if ((!phoneNumber || phoneNumber === "غير محدد") && cart.userId) {
            try {
              const userProfile = await fetchUserProfile(cart.userId, db);
              if (userProfile) {
                phoneNumber =
                  userProfile.phoneNumber || userProfile.phone || phoneNumber;
              }
            } catch (err) {
              console.error("Error fetching user profile:", err);
            }
          }

          // Fallback to user profile for name and email if not found in form
          if ((!customerName || customerName === "غير محدد") && cart.userId) {
            try {
              const userProfile = await fetchUserProfile(cart.userId, db);
              if (userProfile && userProfile.displayName) {
                customerName = userProfile.displayName;
              }
            } catch (err) {
              console.error("Error fetching user profile:", err);
            }
          }

          if ((!customerEmail || customerEmail === "غير محدد") && cart.userId) {
            try {
              const userProfile = await fetchUserProfile(cart.userId, db);
              if (userProfile && userProfile.email) {
                customerEmail = userProfile.email;
              }
            } catch (err) {
              console.error("Error fetching user profile:", err);
            }
          }

          return {
            ...cart,
            customerPhone:
              phoneNumber || cart.customerPhone || cart.phone || "غير محدد",
            customerName:
              customerName || cart.customerName || cart.name || "غير محدد",
            customerEmail:
              customerEmail || cart.customerEmail || cart.email || "غير محدد",
          };
        })
      );

      // Sort by createdAt in descending order (newest first) in memory
      const sortedCarts = cartsData.sort((a, b) => {
        const dateA = a.createdAt
          ? new Date(a.createdAt).getTime()
          : a.createdAt?.toDate
          ? a.createdAt.toDate().getTime()
          : 0;
        const dateB = b.createdAt
          ? new Date(b.createdAt).getTime()
          : b.createdAt?.toDate
          ? b.createdAt.toDate().getTime()
          : 0;
        return dateB - dateA; // Descending order
      });

      setAbandonedCarts(sortedCarts);
    } catch (err) {
      console.error("Error fetching abandoned carts:", err);
      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const toggleRowExpansion = async (cartId) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(cartId)) {
        newSet.delete(cartId);
      } else {
        newSet.add(cartId);
        // Fetch products when expanding
        const cart = abandonedCarts.find((c) => c.id === cartId);
        if (cart && !cartProducts[cartId]) {
          setProductsLoading((prev) => ({ ...prev, [cartId]: true }));
          getProducts(cart).then((products) => {
            setCartProducts((prev) => ({ ...prev, [cartId]: products }));
            setProductsLoading((prev) => ({ ...prev, [cartId]: false }));
          });
        }
      }
      return newSet;
    });
  };

  const toggleReminderDropdown = (cartId) => {
    setReminderDropdowns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(cartId)) {
        newSet.delete(cartId);
      } else {
        newSet.add(cartId);
      }
      return newSet;
    });
  };

  // Helper function to generate payment completion link
  // Always use production domain for links sent to users
  const getPaymentLink = (cartId, cartCollectionName) => {
    const baseUrl = "https://go-umrah.net";
    // For store carts, link to cart page since they haven't created a booking yet
    if (cartCollectionName === "storeCarts") {
      return `${baseUrl}/cart`;
    }
    return `${baseUrl}/payment-status?bookingId=${cartId}`;
  };

  // Helper function to get product name from cart
  const getProductNameFromCart = (cart) => {
    // Handle store carts
    if (cart.collectionName === "storeCarts") {
      if (cart.cartItems && Array.isArray(cart.cartItems) && cart.cartItems.length > 0) {
        if (cart.cartItems.length === 1) {
          return cart.cartItems[0].name || "منتج من المتجر";
        }
        return `سلة متجر (${cart.cartItems.length} منتجات)`;
      }
      return "سلة متجر";
    }

    let productName = cart.productName;

    // Handle flight bookings
    if (
      (cart.productType === "flight" || cart.productType === "flight_search") &&
      cart.flightDetails
    ) {
      const flight = cart.flightDetails;
      const from = flight.from || "غير محدد";
      const to = flight.to || "غير محدد";
      const tripType =
        flight.tripType === "roundTrip" ? "ذهاب وعودة" : "ذهاب فقط";
      if (!productName) {
        productName = `رحلة طيران: ${from} - ${to} (${tripType})`;
      }
    }

    // Check other possible product name fields
    if (!productName) {
      productName =
        cart.name ||
        cart.attractionName ||
        cart.hotelData?.name ||
        cart.productDetails?.name ||
        cart.tripFormData?.["اسم المنتج"] ||
        null;
    }

    return productName || "منتج غير محدد";
  };

  const handleSendNotification = async () => {
    if (!selectedCart || !customMessage.trim()) {
      alert("يرجى كتابة رسالة الإشعار");
      return;
    }

    setSendingSMS(true);
    try {
      // Import notification service
      const { sendNotification } = await import(
        "../services/notificationService"
      );

      const totalPrice = selectedCart.totalPrice || selectedCart.basePrice || 0;
      const productCount = selectedCart.collectionName === "storeCarts"
        ? (selectedCart.cartItems?.length || 0)
        : (selectedCart.selectedOptions?.length || 1);
      const paymentLink = getPaymentLink(selectedCart.id, selectedCart.collectionName || selectedCart.sourceCollection);
      const productName = getProductNameFromCart(selectedCart);

      const notificationTitle = "تذكير: سلة تسوق غير مكتملة";

      // Add payment link to the message
      const messageWithLink = `${customMessage.trim()}

لإكمال عملية الشراء، يرجى الضغط على الرابط التالي:
${paymentLink}`;

      // Send notification with custom message
      // Only include defined values in metadata
      const metadata = {
        cartId: selectedCart.id,
        totalPrice,
        productCount,
        productName,
      };

      // Only add sourceCollection if it exists
      if (selectedCart.sourceCollection) {
        metadata.sourceCollection = selectedCart.sourceCollection;
      }

      await sendNotification(
        selectedCart.userId,
        notificationTitle,
        messageWithLink,
        "reminder",
        metadata
      );

      // Update reminder log
      const collectionName = selectedCart.sourceCollection || "bookings";
      const cartRef = doc(db, collectionName, selectedCart.id);
      const reminderLog = {
        method: "notification",
        timestamp: new Date().toISOString(),
        status: "sent",
      };
      await updateDoc(cartRef, {
        reminderLog: arrayUnion(reminderLog),
        updatedAt: new Date().toISOString(),
      });

      alert(
        `✅ تم إرسال إشعار بنجاح إلى ${selectedCart.customerName || "المستخدم"}`
      );

      // Close modal and reset
      setShowMessageModal(false);
      setSelectedCart(null);
      setCustomMessage("");

      // Refresh data
      await fetchAbandonedCarts();
    } catch (notifError) {
      console.error("Notification sending error:", notifError);
      alert(
        `❌ فشل إرسال الإشعار: ${notifError.message}\n\nيرجى المحاولة مرة أخرى.`
      );
    } finally {
      setSendingSMS(false);
    }
  };

  const handleReminder = async (cartId, method) => {
    try {
      const cart = abandonedCarts.find((c) => c.id === cartId);
      if (!cart) {
        alert("لم يتم العثور على السلة المتروكة");
        return;
      }

      // Use the collection name from the cart data
      const collectionName =
        cart.collectionName || cart.sourceCollection || "bookings";
      const cartRef = doc(db, collectionName, cartId);

      // Close dropdown
      setReminderDropdowns((prev) => {
        const newSet = new Set(prev);
        newSet.delete(cartId);
        return newSet;
      });

      // Handle actual sending based on method
      if (method === "sms" && cart.userId) {
        // Open message modal for admin to write custom message
        setSelectedCart(cart);

        // Generate default message
        const customerName = cart.customerName || "عزيزي العميل";
        const totalPrice = cart.totalPrice || cart.basePrice || 0;
        const productCount = cart.collectionName === "storeCarts"
          ? (cart.cartItems?.length || 0)
          : (cart.selectedOptions?.length || 1);
        const paymentLink = getPaymentLink(cart.id, cart.collectionName || cart.sourceCollection);

        const defaultMessage = `مرحباً ${customerName}،

نود أن نذكرك بأن لديك سلة تسوق غير مكتملة في منصة جو عمرة.

عدد المنتجات: ${productCount}
المبلغ الإجمالي: ${totalPrice} ريال سعودي

نرجو إكمال عملية الشراء لتأكيد طلبك.

لإكمال عملية الشراء، يرجى الضغط على الرابط التالي:
${paymentLink}

شكراً لثقتك بنا.
جو عمرة - Go Umrah`;

        setCustomMessage(defaultMessage);
        setShowMessageModal(true);
        return; // Don't send yet, wait for admin confirmation
      } else if (method === "whatsapp") {
        // Check if phone number exists
        if (!cart.customerPhone || cart.customerPhone === "غير محدد") {
          alert(
            "❌ لا يوجد رقم هاتف متاح للعميل.\n\nلا يمكن إرسال رسالة عبر الواتساب."
          );
          return;
        }

        // Clean phone number: remove all non-digit characters
        let phone = cart.customerPhone.replace(/[^0-9]/g, "");

        // Remove leading zeros if present
        phone = phone.replace(/^0+/, "");

        // If phone doesn't start with country code, assume Saudi Arabia (+966)
        if (!phone.startsWith("966") && phone.length > 0) {
          // Check if it's a Saudi number (starts with 5)
          if (phone.startsWith("5") && phone.length === 9) {
            phone = "966" + phone;
          } else if (phone.length === 9) {
            phone = "966" + phone;
          }
        }

        if (phone.length < 9) {
          alert(
            `❌ رقم الهاتف غير صحيح: ${cart.customerPhone}\n\nيرجى التحقق من رقم الهاتف.`
          );
          return;
        }

        // Create WhatsApp message with cart details
        const customerName = cart.customerName || "عزيزي العميل";
        const totalPrice = cart.totalPrice || cart.basePrice || 0;
        const productCount = cart.selectedOptions?.length || 1;
        const paymentLink = getPaymentLink(cart.id);

        const whatsappMessage = encodeURIComponent(
          `مرحباً ${customerName}،

نود أن نذكرك بأن لديك سلة تسوق غير مكتملة في منصة جو عمرة.

عدد المنتجات: ${productCount}
المبلغ الإجمالي: ${totalPrice} ريال سعودي

نرجو إكمال عملية الشراء لتأكيد طلبك.

لإكمال عملية الشراء، يرجى الضغط على الرابط التالي:
${paymentLink}

شكراً لثقتك بنا.
جو عمرة - Go Umrah`
        );

        // Open WhatsApp with pre-filled message
        window.open(`https://wa.me/${phone}?text=${whatsappMessage}`, "_blank");

        // Log reminder
        await updateDoc(cartRef, {
          reminderLog: arrayUnion({
            method: "whatsapp",
            timestamp: new Date().toISOString(),
            status: "sent",
            phone: cart.customerPhone,
          }),
          updatedAt: new Date().toISOString(),
        });
      } else if (method === "email") {
        // Check if email exists
        if (!cart.customerEmail || cart.customerEmail === "غير محدد") {
          alert(
            "❌ لا يوجد بريد إلكتروني متاح للعميل.\n\nلا يمكن إرسال رسالة عبر البريد الإلكتروني."
          );
          return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cart.customerEmail)) {
          alert(
            `❌ عنوان البريد الإلكتروني غير صحيح: ${cart.customerEmail}\n\nيرجى التحقق من عنوان البريد الإلكتروني.`
          );
          return;
        }

        try {
          // Import email service
          const { sendAbandonedCartEmail } = await import(
            "../services/emailService"
          );

          const customerName = cart.customerName || "عزيزي العميل";
          const totalPrice = cart.totalPrice || cart.basePrice || 0;
          const productCount = cart.selectedOptions?.length || 1;
          const paymentLink = getPaymentLink(cart.id);

          // Send email via API
          await sendAbandonedCartEmail(
            cart.customerEmail,
            customerName,
            productCount,
            totalPrice,
            paymentLink
          );

          // Log reminder
          await updateDoc(cartRef, {
            reminderLog: arrayUnion({
              method: "email",
              timestamp: new Date().toISOString(),
              status: "sent",
              email: cart.customerEmail,
            }),
            updatedAt: new Date().toISOString(),
          });

          alert(
            `✅ تم إرسال البريد الإلكتروني بنجاح إلى ${cart.customerEmail}`
          );
        } catch (emailError) {
          console.error("Error sending email:", emailError);
          alert(
            `❌ فشل إرسال البريد الإلكتروني: ${emailError.message}\n\nيرجى التأكد من أن الخادم يعمل وأن Gmail App Password مضبوط بشكل صحيح.`
          );
        }
      }

      // Refresh data
      await fetchAbandonedCarts();
    } catch (err) {
      console.error("Error sending reminder:", err);
      alert("حدث خطأ في إرسال التذكير");
    }
  };

  const handleDeleteCart = async (cartId) => {
    const cart = abandonedCarts.find((c) => c.id === cartId);
    if (!cart) {
      alert("لم يتم العثور على السلة المتروكة");
      return;
    }

    const customerName = cart?.customerName || "هذا الطلب";

    if (
      !window.confirm(
        `هل أنت متأكد من حذف السلة المتروكة للعميل "${customerName}"؟\n\nلا يمكن التراجع عن هذا الإجراء.`
      )
    ) {
      return;
    }

    try {
      // Use the collection name from the cart data
      const collectionName = cart.collectionName || "bookings";
      const cartRef = doc(db, collectionName, cartId);
      await deleteDoc(cartRef);

      // Update local state to remove the deleted cart
      setAbandonedCarts((prevCarts) =>
        prevCarts.filter((cart) => cart.id !== cartId)
      );

      // Close expanded row if it was open
      setExpandedRows((prev) => {
        const newSet = new Set(prev);
        newSet.delete(cartId);
        return newSet;
      });

      alert("تم حذف السلة المتروكة بنجاح");
    } catch (err) {
      console.error("Error deleting cart:", err);
      alert("حدث خطأ في حذف السلة المتروكة");
    }
  };

  const getAbandonmentStep = (cart) => {
    // Handle store carts
    if (cart.collectionName === "storeCarts") {
      return "إضافة المنتج";
    }

    // Determine the abandonment step based on cart data
    if (cart.paymentMethod && cart.paymentStatus === "unpaid") {
      return "إختيار طريقة الدفع";
    } else if (cart.selectedOptions && cart.selectedOptions.length > 0) {
      return "إضافة المنتج";
    } else {
      return "إضافة المنتج";
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "غير محدد";
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  };

  const formatPrice = (price) => {
    if (!price) return "0.00";
    return parseFloat(price).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getProductCount = (cart) => {
    // Handle store carts
    if (cart.collectionName === "storeCarts" && cart.cartItems && Array.isArray(cart.cartItems)) {
      return cart.cartItems.length;
    }
    // Handle regular bookings
    if (cart.selectedOptions && Array.isArray(cart.selectedOptions)) {
      return cart.selectedOptions.length;
    }
    return 1;
  };

  const getProducts = async (cart) => {
    const products = [];

    // Handle store carts differently
    if (cart.collectionName === "storeCarts" && cart.cartItems && Array.isArray(cart.cartItems)) {
      cart.cartItems.forEach((item) => {
        products.push({
          name: item.name || "منتج غير محدد",
          sku: item.id || "N/A",
          quantity: item.quantity || 1,
          price: (item.price || 0) * (item.quantity || 1),
          selectedColor: item.selectedColor,
          selectedSize: item.selectedSize,
          customText: item.customText,
        });
      });
      return products.length > 0 ? products : [{ name: "سلة متجر فارغة", sku: "N/A", quantity: 0, price: 0 }];
    }

    // Try to get product name from various sources
    let productName = cart.productName;

    // Handle flight bookings - construct name from flight details
    if (
      (cart.productType === "flight" || cart.productType === "flight_search") &&
      cart.flightDetails
    ) {
      const flight = cart.flightDetails;
      const from = flight.from || "غير محدد";
      const to = flight.to || "غير محدد";
      const tripType =
        flight.tripType === "roundTrip" ? "ذهاب وعودة" : "ذهاب فقط";

      if (!productName) {
        productName = `رحلة طيران: ${from} - ${to} (${tripType})`;
      }
    }

    // If no productName but we have productId, fetch from products collection
    if (!productName && cart.productId) {
      try {
        const productRef = doc(db, "products", cart.productId);
        const productSnap = await getDoc(productRef);
        if (productSnap.exists()) {
          const productData = productSnap.data();
          productName = productData.name || productData.title || productName;
        }
      } catch (err) {
        console.error("Error fetching product:", err);
      }
    }

    // Check other possible product name fields
    if (!productName) {
      productName =
        cart.name ||
        cart.attractionName ||
        cart.hotelData?.name ||
        cart.productDetails?.name ||
        cart.tripFormData?.["اسم المنتج"] ||
        null;
    }

    // For flight bookings, also check flightDetails in productDetails
    if (!productName && cart.productDetails?.flightDetails) {
      const flight = cart.productDetails.flightDetails;
      const from = flight.from || "غير محدد";
      const to = flight.to || "غير محدد";
      const tripType =
        flight.tripType === "roundTrip" ? "ذهاب وعودة" : "ذهاب فقط";
      productName = `رحلة طيران: ${from} - ${to} (${tripType})`;
    }

    // Add main product if we have a name
    if (productName) {
      products.push({
        name: productName,
        sku: cart.productId || "N/A",
        quantity: 1,
        price: cart.totalPrice || cart.basePrice || 0,
      });
    }

    // Add selected options
    if (cart.selectedOptions && Array.isArray(cart.selectedOptions)) {
      cart.selectedOptions.forEach((option) => {
        if (option.name || option.label) {
          products.push({
            name: option.name || option.label,
            sku: option.id || "N/A",
            quantity: option.quantity || 1,
            price: option.price || 0,
          });
        }
      });
    }

    // Return products or fallback
    return products.length > 0
      ? products
      : [
          {
            name: productName || "منتج غير محدد",
            sku: cart.productId || "N/A",
            quantity: 1,
            price: cart.totalPrice || cart.basePrice || 0,
          },
        ];
  };

  // Apply filters to carts
  const applyFilters = (carts) => {
    return carts.filter((cart) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const customerName = (cart.customerName || "").toLowerCase();
        const customerPhone = (cart.customerPhone || "").toLowerCase();
        const customerEmail = (cart.customerEmail || "").toLowerCase();
        if (
          !customerName.includes(query) &&
          !customerPhone.includes(query) &&
          !customerEmail.includes(query)
        ) {
          return false;
        }
      }

      // Price filters
      const totalPrice = cart.totalPrice || cart.basePrice || 0;
      if (filters.minPrice && totalPrice < parseFloat(filters.minPrice)) {
        return false;
      }
      if (filters.maxPrice && totalPrice > parseFloat(filters.maxPrice)) {
        return false;
      }

      // Date filters
      if (filters.startDate || filters.endDate) {
        const cartDate = cart.createdAt
          ? new Date(cart.createdAt).getTime()
          : cart.createdAt?.toDate
          ? cart.createdAt.toDate().getTime()
          : 0;
        if (filters.startDate) {
          const startDate = new Date(filters.startDate).getTime();
          if (cartDate < startDate) return false;
        }
        if (filters.endDate) {
          const endDate = new Date(filters.endDate).getTime() + 86400000; // Add 24 hours
          if (cartDate > endDate) return false;
        }
      }

      // Abandonment step filter
      if (filters.abandonmentStep) {
        const step = getAbandonmentStep(cart);
        if (step !== filters.abandonmentStep) return false;
      }

      return true;
    });
  };

  const filteredCarts = applyFilters(abandonedCarts);

  // Calculate analytics
  const totalAbandonedCarts = abandonedCarts.length;
  const totalAbandonedPrice = abandonedCarts.reduce((sum, cart) => {
    const price = cart.totalPrice || cart.basePrice || 0;
    return sum + parseFloat(price);
  }, 0);

  // Export all carts to CSV
  const handleExportAll = () => {
    try {
      // Prepare CSV data
      const headers = [
        "اسم العميل",
        "رقم الهاتف",
        "البريد الإلكتروني",
        "قيمة السلة (SAR)",
        "عدد المنتجات",
        "خطوة ترك السلة",
        "تاريخ الإنشاء",
        "معرف السلة",
      ];

      const rows = filteredCarts.map((cart) => {
        const totalPrice = cart.totalPrice || cart.basePrice || 0;
        return [
          cart.customerName || "غير محدد",
          cart.customerPhone || "غير محدد",
          cart.customerEmail || "غير محدد",
          formatPrice(totalPrice),
          getProductCount(cart),
          getAbandonmentStep(cart),
          formatDate(cart.createdAt),
          cart.id,
        ];
      });

      // Convert to CSV format
      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      // Add BOM for UTF-8 to support Arabic
      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      // Create download link
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `السلات_المتروكة_${new Date().toISOString().split("T")[0]}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      alert(`✅ تم تصدير ${filteredCarts.length} سلة بنجاح`);
    } catch (err) {
      console.error("Error exporting carts:", err);
      alert("❌ حدث خطأ في تصدير البيانات");
    }
  };

  // Handle bulk reminder for professional customers
  const handleBulkReminder = async () => {
    if (!bulkReminderCriteria.minPrice || bulkReminderCriteria.minPrice < 0) {
      alert("يرجى إدخال حد أدنى صحيح لقيمة السلة");
      return;
    }

    // Filter carts by criteria (professional = high value carts)
    const professionalCarts = filteredCarts.filter((cart) => {
      const totalPrice = cart.totalPrice || cart.basePrice || 0;
      return totalPrice >= parseFloat(bulkReminderCriteria.minPrice);
    });

    if (professionalCarts.length === 0) {
      alert("لا توجد سلات تطابق المعايير المحددة");
      return;
    }

    if (
      !window.confirm(
        `هل أنت متأكد من إرسال تذكير إلى ${
          professionalCarts.length
        } سلة؟\n\nسيتم إرسال التذكير عبر ${
          bulkReminderCriteria.method === "notification"
            ? "الإشعارات"
            : bulkReminderCriteria.method === "email"
            ? "البريد الإلكتروني"
            : "الواتساب"
        }`
      )
    ) {
      return;
    }

    setSendingBulkReminders(true);
    let successCount = 0;
    let failCount = 0;
    const whatsappContacts = []; // Store WhatsApp contacts for CSV export

    try {
      // If WhatsApp method, prepare contacts list first
      if (bulkReminderCriteria.method === "whatsapp") {
        for (const cart of professionalCarts) {
          if (cart.customerPhone && cart.customerPhone !== "غير محدد") {
            // Clean phone number
            let phone = cart.customerPhone.replace(/[^0-9]/g, "");
            phone = phone.replace(/^0+/, "");

            if (!phone.startsWith("966") && phone.length > 0) {
              if (phone.startsWith("5") && phone.length === 9) {
                phone = "966" + phone;
              } else if (phone.length === 9) {
                phone = "966" + phone;
              }
            }

            if (phone.length >= 9) {
              const customerName = cart.customerName || "عزيزي العميل";
              const totalPrice = cart.totalPrice || cart.basePrice || 0;
              const productCount = cart.selectedOptions?.length || 1;
              const paymentLink = getPaymentLink(cart.id);

              // Get WhatsApp message template
              const template = getDefaultMessageTemplate();

              const whatsappMessage = template
                .replace(/{customerName}/g, customerName)
                .replace(/{totalPrice}/g, totalPrice)
                .replace(/{productCount}/g, productCount)
                .replace(/{paymentLink}/g, paymentLink);

              whatsappContacts.push({
                phone: phone,
                name: customerName,
                message: whatsappMessage,
                cartId: cart.id,
                totalPrice: totalPrice,
              });
            }
          }
        }

        // Generate and download CSV file for WhatsApp bulk sending
        if (whatsappContacts.length > 0) {
          const headers = [
            "رقم الهاتف",
            "اسم العميل",
            "الرسالة",
            "معرف السلة",
            "قيمة السلة",
          ];
          const rows = whatsappContacts.map((contact) => [
            contact.phone,
            contact.name,
            contact.message.replace(/\n/g, " ").replace(/"/g, '""'),
            contact.cartId,
            contact.totalPrice,
          ]);

          const csvContent = [
            headers.join(","),
            ...rows.map((row) =>
              row
                .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
                .join(",")
            ),
          ].join("\n");

          const BOM = "\uFEFF";
          const blob = new Blob([BOM + csvContent], {
            type: "text/csv;charset=utf-8;",
          });

          const link = document.createElement("a");
          const url = URL.createObjectURL(blob);
          link.setAttribute("href", url);
          link.setAttribute(
            "download",
            `واتساب_التذكيرات_${new Date().toISOString().split("T")[0]}.csv`
          );
          link.style.visibility = "hidden";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          // Log all reminders
          for (const contact of whatsappContacts) {
            try {
              const cart = professionalCarts.find(
                (c) => c.id === contact.cartId
              );
              if (cart) {
                const collectionName =
                  cart.collectionName || cart.sourceCollection || "bookings";
                const cartRef = doc(db, collectionName, cart.id);
                await updateDoc(cartRef, {
                  reminderLog: arrayUnion({
                    method: "whatsapp",
                    timestamp: new Date().toISOString(),
                    status: "pending",
                    phone: contact.phone,
                    bulk: true,
                  }),
                  updatedAt: new Date().toISOString(),
                });
              }
            } catch (err) {
              console.error(
                `Error logging WhatsApp reminder for ${contact.cartId}:`,
                err
              );
            }
          }

          alert(
            `✅ تم إنشاء ملف CSV للواتساب بنجاح!\n\nتم تحضير ${
              whatsappContacts.length
            } جهة اتصال.\n\nيمكنك استخدام الملف مع أدوات إرسال الواتساب الجماعي مثل:\n- WhatsApp Business API\n- أدوات إرسال جماعي أخرى\n\nتم حفظ الملف: واتساب_التذكيرات_${
              new Date().toISOString().split("T")[0]
            }.csv`
          );
          setShowBulkReminderModal(false);
          setSendingBulkReminders(false);
          await fetchAbandonedCarts();
          return;
        } else {
          alert("❌ لا توجد أرقام هواتف صحيحة لإرسال رسائل الواتساب");
          setSendingBulkReminders(false);
          return;
        }
      }

      // Handle notification and email methods
      // Filter valid carts first
      const validCarts = professionalCarts.filter((cart) => {
        if (bulkReminderCriteria.method === "notification") {
          return cart.userId;
        } else if (bulkReminderCriteria.method === "email") {
          return (
            cart.customerEmail &&
            cart.customerEmail !== "غير محدد" &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cart.customerEmail)
          );
        }
        return true;
      });

      setBulkProgress({ current: 0, total: validCarts.length });

      for (let i = 0; i < validCarts.length; i++) {
        const cart = validCarts[i];
        try {
          setBulkProgress({ current: i + 1, total: validCarts.length });
          const collectionName =
            cart.collectionName || cart.sourceCollection || "bookings";
          const cartRef = doc(db, collectionName, cart.id);

          if (bulkReminderCriteria.method === "notification" && cart.userId) {
            const { sendNotification } = await import(
              "../services/notificationService"
            );

            const totalPrice = cart.totalPrice || cart.basePrice || 0;
            const productCount = cart.selectedOptions?.length || 1;
            const paymentLink = getPaymentLink(cart.id);
            const productName = getProductNameFromCart(cart);

            const notificationTitle = "تذكير: سلة تسوق غير مكتملة";
            const template = getDefaultMessageTemplate();

            // Replace template variables
            const defaultMessage = template
              .replace(/{customerName}/g, cart.customerName || "عزيزي العميل")
              .replace(/{totalPrice}/g, totalPrice)
              .replace(/{productCount}/g, productCount)
              .replace(/{paymentLink}/g, paymentLink);

            const messageWithLink = `${defaultMessage.trim()}

لإكمال عملية الشراء، يرجى الضغط على الرابط التالي:
${paymentLink}`;

            const metadata = {
              cartId: cart.id,
              totalPrice,
              productCount,
              productName,
            };

            if (cart.sourceCollection) {
              metadata.sourceCollection = cart.sourceCollection;
            }

            await sendNotification(
              cart.userId,
              notificationTitle,
              messageWithLink,
              "reminder",
              metadata
            );

            await updateDoc(cartRef, {
              reminderLog: arrayUnion({
                method: "notification",
                timestamp: new Date().toISOString(),
                status: "sent",
                bulk: true,
              }),
              updatedAt: new Date().toISOString(),
            });

            successCount++;
          } else if (
            bulkReminderCriteria.method === "email" &&
            cart.customerEmail &&
            cart.customerEmail !== "غير محدد"
          ) {
            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(cart.customerEmail)) {
              console.warn(`Invalid email format: ${cart.customerEmail}`);
              failCount++;
              continue;
            }

            try {
              const { sendAbandonedCartEmail } = await import(
                "../services/emailService"
              );

              const customerName = cart.customerName || "عزيزي العميل";
              const totalPrice = cart.totalPrice || cart.basePrice || 0;
              const productCount = cart.selectedOptions?.length || 1;
              const paymentLink = getPaymentLink(cart.id);

              // Send email via API
              await sendAbandonedCartEmail(
                cart.customerEmail,
                customerName,
                productCount,
                totalPrice,
                paymentLink
              );

              // Log reminder
              await updateDoc(cartRef, {
                reminderLog: arrayUnion({
                  method: "email",
                  timestamp: new Date().toISOString(),
                  status: "sent",
                  email: cart.customerEmail,
                  bulk: true,
                }),
                updatedAt: new Date().toISOString(),
              });

              successCount++;
            } catch (emailError) {
              console.error(
                `Error sending email to ${cart.customerEmail}:`,
                emailError
              );

              // Log failed attempt
              try {
                await updateDoc(cartRef, {
                  reminderLog: arrayUnion({
                    method: "email",
                    timestamp: new Date().toISOString(),
                    status: "failed",
                    email: cart.customerEmail,
                    bulk: true,
                    error: emailError.message,
                  }),
                  updatedAt: new Date().toISOString(),
                });
              } catch (logError) {
                console.error("Error logging failed email:", logError);
              }

              failCount++;
            }
          } else if (
            bulkReminderCriteria.method === "whatsapp" &&
            cart.customerPhone &&
            cart.customerPhone !== "غير محدد"
          ) {
            // For WhatsApp bulk, we'll generate a CSV file with all contacts
            // This will be handled after the loop
            successCount++;
          } else {
            failCount++;
          }

          // Delay between emails to avoid rate limiting (500ms for email, 100ms for notifications)
          const delay = bulkReminderCriteria.method === "email" ? 500 : 100;
          await new Promise((resolve) => setTimeout(resolve, delay));
        } catch (err) {
          console.error(`Error sending reminder to cart ${cart.id}:`, err);
          failCount++;
        }
      }

      // Show detailed results
      const methodName =
        bulkReminderCriteria.method === "notification"
          ? "الإشعارات"
          : bulkReminderCriteria.method === "email"
          ? "البريد الإلكتروني"
          : "الواتساب";

      alert(
        `✅ تم إكمال عملية الإرسال!\n\nالطريقة: ${methodName}\n\nالنتائج:\n✅ نجح: ${successCount}\n❌ فشل: ${failCount}\n\nالمجموع: ${
          successCount + failCount
        }`
      );

      setBulkProgress({ current: 0, total: 0 });
      setShowBulkReminderModal(false);
      await fetchAbandonedCarts();
    } catch (err) {
      console.error("Error in bulk reminder:", err);
      alert(`❌ حدث خطأ في إرسال التذكيرات: ${err.message}`);
    } finally {
      setSendingBulkReminders(false);
    }
  };

  // Get default message template
  const getDefaultMessageTemplate = () => {
    return `مرحباً {customerName}،

نود أن نذكرك بأن لديك سلة تسوق غير مكتملة في منصة جو عمرة.

عدد المنتجات: {productCount}
المبلغ الإجمالي: {totalPrice} ريال سعودي

نرجو إكمال عملية الشراء لتأكيد طلبك.

لإكمال عملية الشراء، يرجى الضغط على الرابط التالي:
{paymentLink}

شكراً لثقتك بنا.
جو عمرة - Go Umrah`;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        <h1 className="text-2xl font-bold mb-6 text-[hsl(173,100%,25%)]">
          السلات المتروكة
        </h1>

        {/* Analytics Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Total Abandoned Carts Card */}
          <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl shadow-lg p-6 text-white transform transition-all hover:scale-105 hover:shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm font-medium mb-2">
                  اجمالي عدد الطلبات المتروكة
                </p>
                <p className="text-4xl font-bold">
                  {totalAbandonedCarts.toLocaleString("ar-SA")}
                </p>
                <p className="text-purple-200 text-xs mt-2">سلة متروكة</p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-full p-4">
                <FaShoppingCart className="text-4xl" />
              </div>
            </div>
          </div>

          {/* Total Abandoned Price Card */}
          <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-xl shadow-lg p-6 text-white transform transition-all hover:scale-105 hover:shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium mb-2">
                  اجمالي السعر للطلبات المتروكة
                </p>
                <p className="text-4xl font-bold">
                  {formatPrice(totalAbandonedPrice)}
                </p>
                <p className="text-green-200 text-xs mt-2">ريال سعودي</p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-full p-4">
                <FaMoneyBillWave className="text-4xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Top Controls */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Left Side - Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowBulkReminderModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
              >
                <FaBell />
                <span>تذكير مجموعة عملاء</span>
                <span className="text-xs bg-yellow-400 text-yellow-900 px-1 rounded">
                  الإحترافية
                </span>
              </button>
              <button
                onClick={handleExportAll}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <FaDownload />
                <span>تصدير الكل</span>
              </button>
            </div>

            {/* Center - Search */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="ابحث بواسطة اسم العميل، رقم هاتفه، أو بالبريد الإلكتروني"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Right Side - Filter */}
            <div className="relative filter-dropdown-container">
              <button
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
              >
                <FaFilter />
                <span>تصفية السلات</span>
                {showFilterDropdown ? (
                  <FaChevronUp className="text-sm" />
                ) : (
                  <FaChevronDown className="text-sm" />
                )}
              </button>
              {showFilterDropdown && (
                <div className="absolute left-0 top-full mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-20 p-4 min-w-[300px]">
                  <div className="space-y-4">
                    <h3 className="font-bold text-gray-800 mb-3">
                      تصفية السلات المتروكة
                    </h3>

                    {/* Price Range */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        نطاق السعر (SAR)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="الحد الأدنى"
                          value={filters.minPrice}
                          onChange={(e) =>
                            setFilters({ ...filters, minPrice: e.target.value })
                          }
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                        <input
                          type="number"
                          placeholder="الحد الأقصى"
                          value={filters.maxPrice}
                          onChange={(e) =>
                            setFilters({ ...filters, maxPrice: e.target.value })
                          }
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    {/* Date Range */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        نطاق التاريخ
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={filters.startDate}
                          onChange={(e) =>
                            setFilters({
                              ...filters,
                              startDate: e.target.value,
                            })
                          }
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                        <input
                          type="date"
                          value={filters.endDate}
                          onChange={(e) =>
                            setFilters({ ...filters, endDate: e.target.value })
                          }
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    {/* Abandonment Step */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        خطوة ترك السلة
                      </label>
                      <select
                        value={filters.abandonmentStep}
                        onChange={(e) =>
                          setFilters({
                            ...filters,
                            abandonmentStep: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      >
                        <option value="">الكل</option>
                        <option value="إضافة المنتج">إضافة المنتج</option>
                        <option value="إختيار طريقة الدفع">
                          إختيار طريقة الدفع
                        </option>
                      </select>
                    </div>

                    {/* Filter Actions */}
                    <div className="flex gap-2 pt-2 border-t">
                      <button
                        onClick={() => {
                          setFilters({
                            minPrice: "",
                            maxPrice: "",
                            startDate: "",
                            endDate: "",
                            abandonmentStep: "",
                          });
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm"
                      >
                        إعادة تعيين
                      </button>
                      <button
                        onClick={() => setShowFilterDropdown(false)}
                        className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                      >
                        تطبيق
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg w-full shadow-lg overflow-hidden">
          <div className="w-full">
            <table className="w-full table-auto">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700 text-sm font-semibold">
                  <th className="py-4 px-4 text-center w-[15%]">اسم العميل</th>
                  <th className="py-4 px-4 text-center w-[10%]">قيمة السلة</th>
                  <th className="py-4 px-4 text-center w-[10%]">
                    خطوة ترك السلة
                  </th>
                  <th className="py-4 px-4 text-center w-[19%]">
                    تاريخ الإنشاء
                  </th>
                  <th className="py-4 px-4 text-center w-[20%]">رقم العميل</th>
                  <th className="py-4 px-4 text-center w-[13%]">
                    البريد الإلكتروني
                  </th>
                  <th className="py-4 px-4 text-center w-[8%]">
                    إرسال التنبيه
                  </th>
                  <th className="py-4 px-4 text-center w-[5%]">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCarts.map((cart) => {
                  const isExpanded = expandedRows.has(cart.id);
                  const showReminderDropdown = reminderDropdowns.has(cart.id);
                  const products = cartProducts[cart.id] || [];
                  const isLoadingProducts = productsLoading[cart.id] || false;
                  const totalPrice = cart.totalPrice || cart.basePrice || 0;

                  return (
                    <React.Fragment key={cart.id}>
                      <tr className="hover:bg-gray-50 transition-colors border-b border-gray-100">
                        <td className="py-4 px-4 text-sm font-medium text-center">
                          {cart.customerName || "غير محدد"}
                        </td>
                        <td className="py-4 px-4 text-sm text-center">
                          <div className="text-green-600 font-semibold text-base">
                            {formatPrice(totalPrice)} SAR
                          </div>
                          <div className="text-gray-500 text-xs mt-1">
                            {getProductCount(cart)} منتجات
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm text-center">
                          <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs font-medium">
                            {getAbandonmentStep(cart)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-sm text-gray-600 text-center">
                          {formatDate(cart.createdAt)}
                        </td>
                        <td className="py-4 px-4 text-sm text-center" dir="ltr">
                          {cart.customerPhone || "غير محدد"}
                        </td>
                        <td className="py-4 px-4 text-sm text-gray-600 text-center">
                          {cart.customerEmail || "غير محدد"}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() => toggleRowExpansion(cart.id)}
                              className="text-purple-600 hover:text-purple-800 cursor-pointer"
                            >
                              {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
                            </button>
                            <div className="relative reminder-dropdown-container">
                              <button
                                onClick={() => toggleReminderDropdown(cart.id)}
                                className="flex items-center gap-2 px-3 py-1 border border-purple-300 rounded-lg text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                              >
                                <FaBell />
                                <span>تذكير</span>
                                <FaChevronDown className="text-xs" />
                              </button>
                              {showReminderDropdown && (
                                <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[250px]">
                                  <button
                                    onClick={() =>
                                      handleReminder(cart.id, "sms")
                                    }
                                    disabled={sendingSMS}
                                    className="w-full text-right px-4 py-2 hover:bg-gray-50 flex items-center justify-between cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    <span>
                                      {sendingSMS
                                        ? "جاري الإرسال..."
                                        : "إرسال إشعار"}
                                    </span>
                                    <FaSms className="text-gray-600" />
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleReminder(cart.id, "whatsapp")
                                    }
                                    className="w-full text-right px-4 py-2 hover:bg-gray-50 flex items-center justify-between border-t cursor-pointer"
                                  >
                                    <span>إرسال رسالة عن طريق الواتساب</span>
                                    <FaWhatsapp className="text-green-600" />
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleReminder(cart.id, "email")
                                    }
                                    className="w-full text-right px-4 py-2 hover:bg-gray-50 flex items-center justify-between border-t cursor-pointer"
                                  >
                                    <span>
                                      إرسال رسالة عن طريق البريد الإلكتروني
                                    </span>
                                    <FaEnvelope className="text-blue-600" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={() => handleDeleteCart(cart.id)}
                            className="flex items-center justify-center w-9 h-9 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all hover:scale-110 shadow-md hover:shadow-lg mx-auto cursor-pointer"
                            title="حذف السلة المتروكة"
                          >
                            <FaTrash size={14} />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan="8" className="bg-gray-50 p-6">
                            <div className="space-y-6">
                              {/* Products Section */}
                              <div>
                                <h3 className="text-lg font-bold mb-4 text-gray-800">
                                  المنتجات المضافة في السلة
                                </h3>
                                <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                  <table className="min-w-full">
                                    <thead className="bg-gray-100">
                                      <tr>
                                        <th className="py-2 px-4 text-center text-sm font-semibold">
                                          اسم المنتج
                                        </th>
                                        <th className="py-2 px-4 text-center text-sm font-semibold">
                                          الكمية الحالية
                                        </th>
                                        <th className="py-2 px-4 text-center text-sm font-semibold">
                                          السعر
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {isLoadingProducts ? (
                                        <tr>
                                          <td
                                            colSpan="3"
                                            className="py-4 text-center text-gray-500"
                                          >
                                            جاري التحميل...
                                          </td>
                                        </tr>
                                      ) : products.length > 0 ? (
                                        products.map((product, idx) => (
                                          <tr
                                            key={idx}
                                            className="border-b border-gray-200"
                                          >
                                            <td className="py-2 px-4 text-sm text-center">
                                              {product.name}
                                            </td>
                                            <td className="py-2 px-4 text-sm text-center">
                                              {product.quantity}
                                            </td>
                                            <td className="py-2 px-4 text-sm text-center">
                                              {formatPrice(product.price)} SAR
                                            </td>
                                          </tr>
                                        ))
                                      ) : (
                                        <tr>
                                          <td
                                            colSpan="3"
                                            className="py-4 text-center text-gray-500"
                                          >
                                            لا توجد منتجات
                                          </td>
                                        </tr>
                                      )}
                                    </tbody>
                                    <tfoot>
                                      <tr className="bg-gray-50">
                                        <td
                                          colSpan="2"
                                          className="py-2 px-4 text-center font-bold"
                                        >
                                          الإجمالي
                                        </td>
                                        <td className="py-2 px-4 text-sm font-bold text-center">
                                          {formatPrice(totalPrice)} SAR
                                        </td>
                                      </tr>
                                    </tfoot>
                                  </table>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {filteredCarts.length === 0 && (
          <div className="text-center py-10 bg-white rounded-lg shadow-md">
            <p className="text-gray-500 text-lg">
              {searchQuery
                ? "لا توجد نتائج للبحث"
                : "لا توجد سلات متروكة في الوقت الحالي"}
            </p>
          </div>
        )}
      </div>

      {/* Message Modal */}
      {showMessageModal && selectedCart && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,35%)] text-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">إرسال إشعار للمستخدم</h2>
                <button
                  onClick={() => {
                    setShowMessageModal(false);
                    setSelectedCart(null);
                    setCustomMessage("");
                  }}
                  className="text-white hover:text-gray-200 text-2xl cursor-pointer"
                >
                  ×
                </button>
              </div>
              <p className="text-sm mt-2 text-gray-100">
                إلى: {selectedCart.customerName || "المستخدم"} (
                {selectedCart.customerEmail || "غير محدد"})
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  عنوان الإشعار
                </label>
                <input
                  type="text"
                  value="تذكير: سلة تسوق غير مكتملة"
                  disabled
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  محتوى الرسالة
                </label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={12}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent resize-none"
                  placeholder="اكتب رسالة الإشعار هنا..."
                  dir="rtl"
                />
                <p className="text-xs text-gray-500 mt-2">
                  يمكنك تعديل الرسالة الافتراضية أو كتابة رسالة مخصصة
                </p>
              </div>

              {/* Preview */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">
                  معاينة الإشعار:
                </h3>
                <div className="bg-white rounded p-3 border border-gray-200">
                  <p className="font-semibold text-sm text-gray-800 mb-2">
                    تذكير: سلة تسوق غير مكتملة
                  </p>
                  <p className="text-sm text-gray-600 whitespace-pre-line">
                    {customMessage || "اكتب الرسالة أعلاه..."}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-gray-200 p-6 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowMessageModal(false);
                  setSelectedCart(null);
                  setCustomMessage("");
                }}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer disabled:cursor-not-allowed"
                disabled={sendingSMS}
              >
                إلغاء
              </button>
              <button
                onClick={handleSendNotification}
                disabled={sendingSMS || !customMessage.trim()}
                className="px-6 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
              >
                {sendingSMS ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>جاري الإرسال...</span>
                  </>
                ) : (
                  "إرسال الإشعار"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Reminder Modal */}
      {showBulkReminderModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  تذكير مجموعة عملاء الإحترافية
                </h2>
                <button
                  onClick={() => setShowBulkReminderModal(false)}
                  className="text-white hover:text-gray-200 text-2xl cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  الحد الأدنى لقيمة السلة (SAR)
                </label>
                <input
                  type="number"
                  value={bulkReminderCriteria.minPrice}
                  onChange={(e) =>
                    setBulkReminderCriteria({
                      ...bulkReminderCriteria,
                      minPrice: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                  placeholder="5000"
                  min="0"
                />
                <p className="text-xs text-gray-500 mt-1">
                  سيتم إرسال التذكير للعملاء الذين لديهم سلات بقيمة أكبر من أو
                  تساوي هذا المبلغ
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  طريقة الإرسال
                </label>
                <select
                  value={bulkReminderCriteria.method}
                  onChange={(e) =>
                    setBulkReminderCriteria({
                      ...bulkReminderCriteria,
                      method: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                >
                  <option value="notification">إشعار داخل التطبيق</option>
                  <option value="email">بريد إلكتروني</option>
                  <option value="whatsapp">واتساب</option>
                </select>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-yellow-800">
                  عدد السلات المطابقة:{" "}
                  {
                    filteredCarts.filter(
                      (cart) =>
                        (cart.totalPrice || cart.basePrice || 0) >=
                        (bulkReminderCriteria.minPrice || 0)
                    ).length
                  }
                </p>
                {bulkReminderCriteria.method === "whatsapp" ? (
                  <p className="text-xs text-yellow-700 mt-2">
                    ⚠️ سيتم إنشاء ملف CSV يحتوي على أرقام الهواتف والرسائل.
                    يمكنك استخدام هذا الملف مع أدوات إرسال الواتساب الجماعي.
                  </p>
                ) : bulkReminderCriteria.method === "email" ? (
                  <p className="text-xs text-yellow-700 mt-2">
                    📧 سيتم إرسال البريد الإلكتروني تلقائياً إلى جميع العملاء
                    المطابقين. قد تستغرق العملية بضع دقائق حسب العدد.
                  </p>
                ) : (
                  <p className="text-xs text-yellow-700 mt-2">
                    🔔 سيتم إرسال الإشعارات تلقائياً إلى جميع العملاء المطابقين
                    داخل التطبيق.
                  </p>
                )}
                {sendingBulkReminders && bulkProgress.total > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-yellow-800 mb-1">
                      <span>جاري الإرسال...</span>
                      <span>
                        {bulkProgress.current} / {bulkProgress.total}
                      </span>
                    </div>
                    <div className="w-full bg-yellow-200 rounded-full h-2">
                      <div
                        className="bg-yellow-600 h-2 rounded-full transition-all duration-300"
                        style={{
                          width: `${
                            (bulkProgress.current / bulkProgress.total) * 100
                          }%`,
                        }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowBulkReminderModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                  disabled={sendingBulkReminders}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleBulkReminder}
                  disabled={sendingBulkReminders}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                >
                  {sendingBulkReminders ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>جاري الإرسال...</span>
                    </>
                  ) : (
                    "إرسال التذكير"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminAbandonedCarts;
