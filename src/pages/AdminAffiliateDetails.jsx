import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  doc,
  getDoc,
  updateDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import {
  FaEdit,
  FaBan,
  FaCopy,
  FaCalendarAlt,
  FaPhone,
  FaEnvelope,
  FaGlobe,
  FaFileAlt,
  FaLink,
  FaArrowRight,
} from "react-icons/fa";

const AdminAffiliateDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [marketer, setMarketer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState([]);
  const [notes, setNotes] = useState([]);
  const [visits, setVisits] = useState([]);
  const [newNote, setNewNote] = useState("");
  const [dateRange, setDateRange] = useState({
    fromDate: "",
    toDate: "",
  });
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});

  useEffect(() => {
    if (!currentUser || currentUser.email !== "taw3iaaa@gmail.com") {
      navigate("/admin/login");
      return;
    }
    if (id) {
      fetchMarketerDetails();
      fetchNotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, navigate, id]);

  const fetchMarketerDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const marketerRef = doc(db, "affiliates", id);
      const marketerSnap = await getDoc(marketerRef);

      if (!marketerSnap.exists()) {
        setError("المسوق غير موجود");
        return;
      }

      const data = marketerSnap.data();
      setMarketer({
        id: marketerSnap.id,
        ...data,
      });

      // Set default values for editing
      setEditValues({
        name: data.name || data.displayName || "",
        phone: data.phone || data.phoneNumber || "",
        country: data.country || "",
        commissionType: data.commissionType || "percentage",
        commissionValue: data.commissionValue || data.commissionRate || 0,
        commissionApplyOn: data.commissionApplyOn || "total",
        commissionApplyWhen: data.commissionApplyWhen || "new",
        couponCode: data.couponCode || "",
        productScope: data.productScope || "all",
      });
    } catch (err) {
      console.error("Error fetching marketer details:", err);

      // Check if it's a network/connection error
      if (
        err.code === "unavailable" ||
        err.message?.includes("offline") ||
        err.message?.includes("Failed to get document")
      ) {
        setError(
          "⚠️ لا يمكن الاتصال بخادم قاعدة البيانات. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى."
        );
      } else {
        setError("حدث خطأ في تحميل بيانات المسوق");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const ordersRef = collection(db, "bookings");
      const umrahSubmissionsRef = collection(db, "umrahFormSubmissions");

      // Get marketer's coupon code and affiliate code
      const marketerCouponCode = marketer?.couponCode;
      const marketerAffiliateCode = marketer?.affiliateCode;

      // Try to fetch orders by affiliateId first
      let ordersData = [];
      let useFallback = false;

      try {
        const q = query(
          ordersRef,
          where("affiliateId", "==", id),
          orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(q);
        ordersData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          orderType: "booking", // Mark as booking
        }));
      } catch {
        useFallback = true;
        // Don't throw error here, continue to try coupon code query
      }

      // Also fetch orders by coupon code if marketer has one
      if (marketerCouponCode) {
        try {
          const couponQuery = query(
            ordersRef,
            where("couponCode", "==", marketerCouponCode),
            orderBy("createdAt", "desc")
          );
          const couponSnapshot = await getDocs(couponQuery);
          const couponOrders = couponSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            orderType: "booking", // Mark as booking
          }));

          // Merge orders and remove duplicates
          const orderIds = new Set(ordersData.map((o) => o.id));
          couponOrders.forEach((order) => {
            if (!orderIds.has(order.id)) {
              ordersData.push(order);
              orderIds.add(order.id);
            }
          });
        } catch {
          useFallback = true;
        }
      }

      // Also fetch orders by affiliateCode if marketer has one
      if (marketerAffiliateCode) {
        try {
          const affiliateCodeQuery = query(
            ordersRef,
            where("affiliateCode", "==", marketerAffiliateCode),
            orderBy("createdAt", "desc")
          );
          const affiliateCodeSnapshot = await getDocs(affiliateCodeQuery);
          const affiliateCodeOrders = affiliateCodeSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            orderType: "booking", // Mark as booking
          }));

          // Merge orders and remove duplicates
          const orderIds = new Set(ordersData.map((o) => o.id));
          affiliateCodeOrders.forEach((order) => {
            if (!orderIds.has(order.id)) {
              ordersData.push(order);
              orderIds.add(order.id);
            }
          });
        } catch {
          useFallback = true;
        }
      }

      // Fetch Umrah Form Submissions (flexible Umrah) by affiliateId
      try {
        const umrahQuery = query(
          umrahSubmissionsRef,
          where("affiliateId", "==", id),
          orderBy("createdAt", "desc")
        );
        const umrahSnapshot = await getDocs(umrahQuery);
        const umrahOrders = umrahSnapshot.docs.map((doc) => {
          const data = doc.data();
          const mappedOrder = {
            id: doc.id,
            ...data,
            orderType: "umrahSubmission", // Mark as umrah submission
            status: data.status, // Preserve original status field
            // Map umrah submission fields to match booking structure
            // Use the actual totalPrice from the submission
            // If price is 1260 (default hardcoded value), treat it as empty/undefined
            // This allows admin to set the actual price manually
            totalPrice:
              data.totalPrice && data.totalPrice !== 1260
                ? data.totalPrice
                : data.price && data.price !== 1260
                ? data.price
                : null,
            productName: data.productName || "عمرة مرنة",
            productId: data.productId || "flexible",
            // For umrah submissions: if status is "approved" or "completed", it's completed and paid
            paymentStatus:
              data.status === "approved" || data.status === "completed"
                ? "paid"
                : data.status === "pending"
                ? "pending_review"
                : "unpaid",
            orderStatus:
              data.status === "approved" || data.status === "completed"
                ? "completed"
                : "pending",
            createdAt: data.createdAt
              ? typeof data.createdAt === "string"
                ? { toDate: () => new Date(data.createdAt) }
                : data.createdAt
              : { toDate: () => new Date() },
          };
          return mappedOrder;
        });

        // Merge umrah orders and remove duplicates
        const orderIds = new Set(ordersData.map((o) => o.id));
        umrahOrders.forEach((order) => {
          if (!orderIds.has(order.id)) {
            ordersData.push(order);
            orderIds.add(order.id);
          }
        });
      } catch {
        // Try fallback for umrah submissions
        try {
          const allUmrahRef = collection(db, "umrahFormSubmissions");
          const allUmrahQuery = query(
            allUmrahRef,
            orderBy("createdAt", "desc"),
            limit(1000)
          );
          const allUmrahSnapshot = await getDocs(allUmrahQuery);
          const allUmrahOrders = allUmrahSnapshot.docs
            .map((doc) => {
              const data = doc.data();
              return {
                id: doc.id,
                ...data,
                orderType: "umrahSubmission",
                status: data.status, // Preserve original status field
                // Use the actual totalPrice from the submission
                // If price is 1260 (default hardcoded value), treat it as empty/null
                // This allows admin to set the actual price manually
                totalPrice:
                  data.totalPrice && data.totalPrice !== 1260
                    ? data.totalPrice
                    : data.price && data.price !== 1260
                    ? data.price
                    : null,
                productName: data.productName || "عمرة مرنة",
                productId: data.productId || "flexible",
                // For umrah submissions: if status is "approved" or "completed", it's completed and paid
                paymentStatus:
                  data.status === "approved" || data.status === "completed"
                    ? "paid"
                    : data.status === "pending"
                    ? "pending_review"
                    : "unpaid",
                orderStatus:
                  data.status === "approved" || data.status === "completed"
                    ? "completed"
                    : "pending",
                createdAt: data.createdAt
                  ? typeof data.createdAt === "string"
                    ? { toDate: () => new Date(data.createdAt) }
                    : data.createdAt
                  : { toDate: () => new Date() },
              };
            })
            .filter((order) => order.affiliateId === id);

          const orderIds = new Set(ordersData.map((o) => o.id));
          allUmrahOrders.forEach((order) => {
            if (!orderIds.has(order.id)) {
              ordersData.push(order);
              orderIds.add(order.id);
            }
          });
        } catch {
          // Ignore fallback errors for umrah submissions
        }
      }

      // If we need to use fallback, trigger fallback block
      // We need to use fallback even if we have umrah orders, because we need to fetch bookings too
      if (useFallback) {
        // Throw error to trigger fallback method which will fetch all bookings and filter in memory
        throw new Error("Index required, using fallback method");
      }

      // Apply date filter in memory if provided
      if (dateRange.fromDate || dateRange.toDate) {
        ordersData = ordersData.filter((order) => {
          const orderDate = order.createdAt?.toDate
            ? order.createdAt.toDate()
            : new Date(order.createdAt);

          if (dateRange.fromDate) {
            const fromDate = new Date(dateRange.fromDate);
            if (orderDate < fromDate) return false;
          }
          if (dateRange.toDate) {
            const toDate = new Date(dateRange.toDate);
            toDate.setHours(23, 59, 59, 999);
            if (orderDate > toDate) return false;
          }
          return true;
        });
      }

      // Sort by date descending
      ordersData.sort((a, b) => {
        const dateA = a.createdAt?.toDate
          ? a.createdAt.toDate().getTime()
          : new Date(a.createdAt).getTime();
        const dateB = b.createdAt?.toDate
          ? b.createdAt.toDate().getTime()
          : new Date(b.createdAt).getTime();
        return dateB - dateA;
      });

      // Always update orders with the fetched data
      setOrders(ordersData.slice(0, 50));
      return; // Exit early if successful
    } catch (err) {
      // Only log if it's not our intentional fallback trigger
      if (err.message !== "Index required, using fallback method") {
        console.error("Error fetching orders:", err);
      }
      // If query fails (e.g., no index), try without where clause and filter in memory
      try {
        const ordersRef = collection(db, "bookings");
        const q = query(ordersRef, orderBy("createdAt", "desc"), limit(1000));
        const snapshot = await getDocs(q);
        let allOrders = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          orderType: "booking",
        }));

        // Also fetch umrah submissions in fallback
        try {
          const umrahSubmissionsRef = collection(db, "umrahFormSubmissions");
          const umrahQuery = query(
            umrahSubmissionsRef,
            orderBy("createdAt", "desc"),
            limit(1000)
          );
          const umrahSnapshot = await getDocs(umrahQuery);
          const umrahOrders = umrahSnapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: doc.id,
              ...data,
              orderType: "umrahSubmission",
              status: data.status, // Preserve original status field
              // Use the actual totalPrice from the submission
              // If price is 1260 (default hardcoded value), treat it as empty/null
              totalPrice:
                data.totalPrice && data.totalPrice !== 1260
                  ? data.totalPrice
                  : data.price && data.price !== 1260
                  ? data.price
                  : null,
              productName: data.productName || "عمرة مرنة",
              productId: data.productId || "flexible",
              // For umrah submissions: if status is "approved" or "completed", it's completed and paid
              // If status is "pending", it's pending_review
              // Otherwise, it's unpaid
              paymentStatus:
                data.status === "approved" || data.status === "completed"
                  ? "paid"
                  : data.status === "pending"
                  ? "pending_review"
                  : "unpaid",
              orderStatus:
                data.status === "approved" || data.status === "completed"
                  ? "completed"
                  : "pending",
              createdAt: data.createdAt
                ? typeof data.createdAt === "string"
                  ? { toDate: () => new Date(data.createdAt) }
                  : data.createdAt
                : { toDate: () => new Date() },
            };
          });
          allOrders = [...allOrders, ...umrahOrders];
        } catch {
          // Ignore errors when fetching umrah submissions in fallback
        }

        // Get marketer's coupon code and affiliate code
        const marketerCouponCode = marketer?.couponCode;
        const marketerAffiliateCode = marketer?.affiliateCode;

        // Filter by affiliateId OR couponCode OR affiliateCode and date range
        const filteredOrders = allOrders.filter((order) => {
          // Check if order is linked to this affiliate
          const isLinkedByAffiliateId = order.affiliateId === id;
          const isLinkedByCouponCode =
            marketerCouponCode && order.couponCode === marketerCouponCode;
          const isLinkedByAffiliateCode =
            marketerAffiliateCode && order.affiliateCode === marketerAffiliateCode;

          if (!isLinkedByAffiliateId && !isLinkedByCouponCode && !isLinkedByAffiliateCode) return false;

          if (dateRange.fromDate || dateRange.toDate) {
            const orderDate = order.createdAt?.toDate
              ? order.createdAt.toDate()
              : new Date(order.createdAt);

            if (dateRange.fromDate) {
              const fromDate = new Date(dateRange.fromDate);
              if (orderDate < fromDate) return false;
            }
            if (dateRange.toDate) {
              const toDate = new Date(dateRange.toDate);
              toDate.setHours(23, 59, 59, 999);
              if (orderDate > toDate) return false;
            }
          }
          return true;
        });

        // Always update orders with the fetched data
        setOrders(filteredOrders.slice(0, 50));
      } catch (fallbackErr) {
        console.error("Error in fallback order fetch:", fallbackErr);
        setOrders([]);
      }
    }
  };

  const fetchNotes = async () => {
    try {
      const notesRef = collection(db, `affiliates/${id}/notes`);
      const q = query(notesRef, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const notesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setNotes(notesData);
    } catch (err) {
      console.error("Error fetching notes:", err);
    }
  };

  const fetchVisits = async () => {
    try {
      const visitsRef = collection(db, "affiliateVisits");
      let q = query(
        visitsRef,
        where("affiliateId", "==", id),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      try {
        const snapshot = await getDocs(q);
        const visitsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setVisits(visitsData);
      } catch {
        // If query fails (e.g., no index), try without where clause and filter in memory
        const allVisitsRef = collection(db, "affiliateVisits");
        const allVisitsQuery = query(
          allVisitsRef,
          orderBy("createdAt", "desc"),
          limit(1000)
        );
        const allSnapshot = await getDocs(allVisitsQuery);
        const allVisits = allSnapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter((visit) => visit.affiliateId === id);
        setVisits(allVisits.slice(0, 100));
      }
    } catch (err) {
      console.error("Error fetching visits:", err);
      setVisits([]);
    }
  };

  useEffect(() => {
    if (id && marketer) {
      fetchOrders();
      fetchVisits();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, id, marketer]);

  const calculateStats = () => {
    const filteredOrders = orders.filter((order) => {
      if (!dateRange.fromDate && !dateRange.toDate) return true;
      const orderDate = order.createdAt?.toDate
        ? order.createdAt.toDate()
        : new Date(order.createdAt);
      if (dateRange.fromDate) {
        const fromDate = new Date(dateRange.fromDate);
        if (orderDate < fromDate) return false;
      }
      if (dateRange.toDate) {
        const toDate = new Date(dateRange.toDate);
        toDate.setHours(23, 59, 59, 999);
        if (orderDate > toDate) return false;
      }
      return true;
    });

    // Filter visits by date range if provided
    const filteredVisits = visits.filter((visit) => {
      if (!dateRange.fromDate && !dateRange.toDate) return true;
      const visitDate = visit.createdAt?.toDate
        ? visit.createdAt.toDate()
        : visit.timestamp?.toDate
        ? visit.timestamp.toDate()
        : new Date(visit.createdAt || visit.timestamp);
      if (dateRange.fromDate) {
        const fromDate = new Date(dateRange.fromDate);
        if (visitDate < fromDate) return false;
      }
      if (dateRange.toDate) {
        const toDate = new Date(dateRange.toDate);
        toDate.setHours(23, 59, 59, 999);
        if (visitDate > toDate) return false;
      }
      return true;
    });

    // Calculate commission based on commissionApplyWhen setting
    // Get the commission apply when setting from editValues or marketer
    const commissionApplyWhen =
      editValues.commissionApplyWhen ||
      marketer?.commissionApplyWhen ||
      "completed";

    // Filter orders based on commissionApplyWhen setting
    // Also exclude orders with missing or zero price (for umrah submissions)
    // Exclude orders without productName or productId
    // Exclude orders without productName AND without valid price
    let eligibleOrders = filteredOrders.filter((order) => {
      // Flight searches are special - they may not have productName/productId
      const isFlightSearch = order.productType === "flight_search";

      // Exclude orders without productName or productId (invalid orders)
      // Exception: flight searches are allowed without productName/productId
      if (!isFlightSearch && !order.productName && !order.productId) {
        return false;
      }

      // Check price for all orders (not just umrah submissions)
      const price =
        parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
      const hasValidPrice =
        price > 0 &&
        order.totalPrice &&
        order.totalPrice !== null &&
        order.totalPrice !== 1260;

      // Exclude orders without productName AND without valid price
      // (Orders with productName but no price are still included for umrah submissions)
      // Exception: flight searches are allowed even without productName
      if (!isFlightSearch && !order.productName && !hasValidPrice) {
        return false;
      }

      // For umrah submissions, check if price is missing or zero
      // If price is missing (null, undefined, or 0), exclude from commission calculation
      // Note: Price 1260 is already converted to null in fetchOrders, so we only check for null/0 here
      if (order.orderType === "umrahSubmission") {
        // Exclude if price is 0, null, or undefined (price 1260 is already converted to null)
        if (price === 0 || !order.totalPrice || order.totalPrice === null) {
          // Exclude from eligible orders if price is missing
          return false;
        }
      }

      // For umrah submissions, also check the original status field
      const isUmrahSubmission = order.orderType === "umrahSubmission";
      const isApproved = isUmrahSubmission
        ? order.status === "approved" || order.status === "completed"
        : false;
      const isCompleted =
        order.orderStatus === "completed" || (isUmrahSubmission && isApproved);

      if (commissionApplyWhen === "new") {
        // For "new" orders: orders that are paid but not fully completed
        // These are orders waiting for admin approval
        // Includes: paid/pending_review but NOT completed
        const isPaidButNotCompleted =
          (order.paymentStatus === "paid" ||
            order.paymentStatus === "pending_review") &&
          !isCompleted;

        return isPaidButNotCompleted;
      } else if (commissionApplyWhen === "completed") {
        // For "completed" orders: fully completed orders only
        // Order must have orderStatus === "completed" (admin approved)
        // For umrah submissions, check status === "approved"

        return isCompleted;
      } else if (commissionApplyWhen === "paid") {
        // Handle legacy "paid" option - include all paid orders (including completed)
        const isPaid =
          order.paymentStatus === "paid" ||
          order.paymentStatus === "pending_review" ||
          isCompleted;
        return isPaid;
      }
      // Default: include all orders if setting is not recognized
      return true;
    });

    // Calculate total sales from eligible orders only
    // Exclude orders with missing, zero, or default (1260) price (for umrah submissions)
    const totalSales = eligibleOrders.reduce((sum, order) => {
      const price =
        parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
      // Only add price if it exists, is greater than 0, and is not the default value (1260)
      if (
        price > 0 &&
        price !== 1260 &&
        order.totalPrice &&
        order.totalPrice !== null &&
        order.totalPrice !== 1260
      ) {
        return sum + price;
      }
      return sum;
    }, 0);

    // Total orders should be eligible orders (orders that will get commission)
    const totalOrders = eligibleOrders.length;
    const totalVisits = filteredVisits.length;

    // Calculate conversion rate
    const conversionRate =
      totalVisits > 0 ? ((totalOrders / totalVisits) * 100).toFixed(2) : 0;

    const commissionRate =
      marketer?.commissionValue || marketer?.commissionRate || 0;
    let totalCommission = 0;

    if (marketer?.commissionType === "percentage") {
      // Calculate commission based on total sales of eligible orders
      // Exclude orders with missing price (null) for umrah submissions
      // Note: Price 1260 is already converted to null in fetchOrders
      const eligibleSales = eligibleOrders.reduce((sum, order) => {
        const price =
          parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
        // Only add price if it exists, is greater than 0, and is not null
        // (price 1260 is already converted to null, so we don't need to check for 1260 here)
        if (price > 0 && order.totalPrice && order.totalPrice !== null) {
          return sum + price;
        }
        return sum;
      }, 0);
      totalCommission = eligibleSales * (commissionRate / 100);
    } else {
      // Fixed commission per eligible order
      totalCommission = eligibleOrders.length * commissionRate;
    }

    return {
      totalSales,
      totalOrders,
      totalCommission,
      totalVisits,
      conversionRate,
    };
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      alert("يرجى كتابة ملاحظة");
      return;
    }

    try {
      const notesRef = collection(db, `affiliates/${id}/notes`);
      await addDoc(notesRef, {
        content: newNote.trim(),
        createdAt: new Date().toISOString(),
        createdBy: currentUser.email,
      });

      setNewNote("");
      fetchNotes();
      alert("تم إضافة الملاحظة بنجاح");
    } catch (err) {
      console.error("Error adding note:", err);
      alert("حدث خطأ في إضافة الملاحظة");
    }
  };

  const handleUpdateField = async (field) => {
    try {
      const updates = {};
      if (field === "personal") {
        updates.name = editValues.name;
        updates.phone = editValues.phone;
        updates.country = editValues.country;
      } else if (field === "commission") {
        updates.commissionType = editValues.commissionType;
        updates.commissionValue = parseFloat(editValues.commissionValue) || 0;
        updates.commissionRate = parseFloat(editValues.commissionValue) || 0;
        updates.commissionApplyOn = editValues.commissionApplyOn;
        updates.commissionApplyWhen = editValues.commissionApplyWhen;

        // Update discount code if marketer is active and has percentage commission
        if (marketer.isActive !== false &&
            editValues.commissionType === "percentage" &&
            editValues.commissionValue > 0) {
          const couponCode = marketer.couponCode || marketer.affiliateCode || id;
          try {
            await setDoc(doc(db, "discountCodes", couponCode), {
              type: "percent",
              value: editValues.commissionValue,
              categories: ["المتجر"],
              affiliateId: id,
              affiliateName: marketer.name || editValues.name,
              updatedAt: new Date().toISOString(),
            }, { merge: true });
          } catch (err) {
            console.error("Error updating discount code:", err);
          }
        }
      } else if (field === "discount") {
        updates.couponCode = editValues.couponCode;
      } else if (field === "products") {
        updates.productScope = editValues.productScope;
      }

      updates.updatedAt = new Date().toISOString();

      await updateDoc(doc(db, "affiliates", id), updates);
      setMarketer((prev) => ({ ...prev, ...updates }));
      setEditingField(null);
      alert("تم التحديث بنجاح");
    } catch (err) {
      console.error("Error updating field:", err);
      alert("حدث خطأ في التحديث");
    }
  };

  const handleBlockMarketer = async () => {
    if (
      !window.confirm(
        `هل أنت متأكد من ${
          marketer?.isActive ? "حظر" : "إلغاء حظر"
        } هذا المسوق؟`
      )
    ) {
      return;
    }

    try {
      await updateDoc(doc(db, "affiliates", id), {
        isActive: !marketer?.isActive,
        updatedAt: new Date().toISOString(),
      });

      setMarketer((prev) => ({ ...prev, isActive: !prev.isActive }));
      alert(`تم ${marketer?.isActive ? "حظر" : "إلغاء حظر"} المسوق بنجاح`);
    } catch (err) {
      console.error("Error blocking marketer:", err);
      alert("حدث خطأ في تحديث حالة المسوق");
    }
  };

  const handleUpdateUmrahPrice = async (orderId, priceValue) => {
    try {
      const price = parseFloat(priceValue);
      if (isNaN(price) || price <= 0) {
        alert("يرجى إدخال سعر صحيح");
        return;
      }

      // Update the umrah form submission in Firestore
      const umrahRef = doc(db, "umrahFormSubmissions", orderId);
      await updateDoc(umrahRef, {
        totalPrice: price,
        price: price,
        updatedAt: new Date().toISOString(),
      });

      // Update the order in local state
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.id === orderId
            ? { ...order, totalPrice: price, price: price }
            : order
        )
      );

      alert("تم تحديث السعر بنجاح");
      // The stats will be recalculated automatically via useMemo
    } catch (err) {
      console.error("Error updating umrah price:", err);
      alert("حدث خطأ في تحديث السعر");
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert("تم نسخ الرابط!");
  };

  const generateAffiliateLinks = () => {
    // Use production domain from environment variable if available, otherwise use current origin
    // In production, set VITE_APP_DOMAIN=https://go-umrah.net in .env file
    const baseUrl =
      import.meta.env.VITE_APP_DOMAIN ||
      import.meta.env.VITE_PUBLIC_URL ||
      (typeof window !== "undefined"
        ? window.location.origin
        : "https://go-umrah.net");

    return {
      salesLink: `${baseUrl}/affiliate/${marketer?.affiliateCode || id}`,
      reportLink: `${baseUrl}/affiliate-reports/${marketer?.reportCode || id}`,
      landingLink: `${baseUrl}/landing?affiliate=${
        marketer?.affiliateCode || id
      }`,
    };
  };

  const formatDate = (dateString) => {
    if (!dateString) return "غير محدد";
    const date = dateString?.toDate
      ? dateString.toDate()
      : new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatPrice = (price) => {
    if (!price) return "0.00";
    return parseFloat(price).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Memoize stats calculation to improve performance
  // Only recalculate when orders, visits, dateRange, or commission settings change
  const stats = useMemo(() => {
    // Early return if no orders to avoid unnecessary calculations
    if (!orders || orders.length === 0) {
      return {
        totalSales: 0,
        totalOrders: 0,
        totalCommission: 0,
        totalVisits: visits?.length || 0,
        conversionRate: 0,
      };
    }
    return calculateStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    orders.length,
    visits.length,
    dateRange.fromDate,
    dateRange.toDate,
    marketer?.commissionApplyWhen,
    marketer?.commissionType,
    marketer?.commissionValue,
    editValues.commissionApplyWhen,
  ]);

  const links = generateAffiliateLinks();

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  if (error || !marketer) {
    return (
      <AdminLayout>
        <div className="text-center py-10">
          <p className="text-red-600 text-lg">{error || "المسوق غير موجود"}</p>
          <button
            onClick={() => navigate("/admin/affiliate-marketing")}
            className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 cursor-pointer"
          >
            العودة إلى قائمة المسوقين
          </button>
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
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
            <span>التسويق بالعمولة</span>
            <FaArrowRight className="text-xs" />
            <span>التفاصيل</span>
          </div>
          <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
            المنتجات التي تطبق عليها العمولة
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* User Info and Date Range */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">
                    {marketer.name || marketer.displayName || "غير محدد"}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    تاريخ الإنشاء: {formatDate(marketer.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    من تاريخ
                  </label>
                  <div className="relative">
                    <FaCalendarAlt className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      value={dateRange.fromDate}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, fromDate: e.target.value })
                      }
                      className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                    />
                  </div>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    إلى تاريخ
                  </label>
                  <div className="relative">
                    <FaCalendarAlt className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      value={dateRange.toDate}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, toDate: e.target.value })
                      }
                      className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-sm text-gray-600 mb-2">إجمالي العمولة</h3>
                <p className="text-2xl font-bold text-purple-600">
                  {formatPrice(stats.totalCommission)} SAR
                </p>
              </div>
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-sm text-gray-600 mb-2">إجمالي المبيعات</h3>
                <p className="text-2xl font-bold text-purple-600">
                  {formatPrice(stats.totalSales)} SAR
                </p>
              </div>
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-sm text-gray-600 mb-2">
                  إجمالي عدد الطلبات
                </h3>
                <p className="text-2xl font-bold text-purple-600">
                  {stats.totalOrders}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  (الطلبات المؤهلة للعمولة)
                </p>
              </div>
            </div>

            {/* Notes Section */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">ملاحظات</h3>
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="اكتب ملاحظة هنا"
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                dir="rtl"
              />
              <button
                onClick={handleAddNote}
                className="mt-3 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
              >
                إضافة ملاحظة
              </button>

              {/* Display Notes */}
              {notes.length > 0 && (
                <div className="mt-6 space-y-3">
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                    >
                      <p className="text-gray-700 whitespace-pre-line">
                        {note.content}
                      </p>
                      <p className="text-xs text-gray-500 mt-2">
                        {formatDate(note.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Products Section */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">للمنتجات</h3>
                <button
                  onClick={() =>
                    setEditingField(
                      editingField === "products" ? null : "products"
                    )
                  }
                  className="flex items-center gap-2 px-3 py-1 text-sm text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                >
                  <FaEdit />
                  <span>تعديل</span>
                </button>
              </div>
              <h4 className="text-md font-semibold text-gray-700 mb-3">
                تطبيق العمولة على
              </h4>
              {editingField === "products" ? (
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="productScope"
                      value="all"
                      checked={editValues.productScope === "all"}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          productScope: e.target.value,
                        })
                      }
                      className="cursor-pointer"
                    />
                    <span>جميع المنتجات</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="productScope"
                      value="specific"
                      checked={editValues.productScope === "specific"}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          productScope: e.target.value,
                        })
                      }
                      className="cursor-pointer"
                    />
                    <span>منتجات محددة</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="productScope"
                      value="categories"
                      checked={editValues.productScope === "categories"}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          productScope: e.target.value,
                        })
                      }
                      className="cursor-pointer"
                    />
                    <span>منتجات تصنيفات محددة</span>
                  </label>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleUpdateField("products")}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
                    >
                      حفظ
                    </button>
                    <button
                      onClick={() => setEditingField(null)}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-gray-700">
                    {editValues.productScope === "all"
                      ? "جميع المنتجات"
                      : editValues.productScope === "specific"
                      ? "منتجات محددة"
                      : "منتجات تصنيفات محددة"}
                  </p>
                </div>
              )}
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">
                أحدث الطلبات
              </h3>
              <div className="space-y-2">
                {orders.length > 0 ? (
                  (() => {
                    // Use the same eligibleOrders from calculateStats to ensure consistency
                    // First, filter by date range (same as calculateStats)
                    const filteredOrders = orders.filter((order) => {
                      if (!dateRange.fromDate && !dateRange.toDate) return true;
                      const orderDate = order.createdAt?.toDate
                        ? order.createdAt.toDate()
                        : new Date(order.createdAt);
                      if (dateRange.fromDate) {
                        const fromDate = new Date(dateRange.fromDate);
                        if (orderDate < fromDate) return false;
                      }
                      if (dateRange.toDate) {
                        const toDate = new Date(dateRange.toDate);
                        toDate.setHours(23, 59, 59, 999);
                        if (orderDate > toDate) return false;
                      }
                      return true;
                    });

                    // Then apply the same eligibility logic as calculateStats
                    const commissionApplyWhen =
                      editValues.commissionApplyWhen ||
                      marketer?.commissionApplyWhen ||
                      "completed";

                    const validOrders = filteredOrders
                      .filter((order) => {
                        // Flight searches are special - they may not have productName/productId
                        const isFlightSearch = order.productType === "flight_search";

                        // Exclude orders without productName or productId (invalid orders)
                        // Exception: flight searches are allowed without productName/productId
                        if (!isFlightSearch && !order.productName && !order.productId) {
                          return false;
                        }

                        // Check price for all orders (not just umrah submissions)
                        const price =
                          parseFloat(order.totalPrice) ||
                          parseFloat(order.price) ||
                          0;
                        const hasValidPrice =
                          price > 0 &&
                          order.totalPrice &&
                          order.totalPrice !== null &&
                          order.totalPrice !== 1260;

                        // Exclude orders without productName AND without valid price
                        // (Orders with productName but no price are still included for umrah submissions)
                        // Exception: flight searches are allowed even without productName
                        if (!isFlightSearch && !order.productName && !hasValidPrice) {
                          return false;
                        }

                        // For umrah submissions, check if price is missing or zero
                        // If price is missing (null, undefined, or 0), exclude from commission calculation
                        // Note: Price 1260 is already converted to null in fetchOrders, so we only check for null/0 here
                        if (order.orderType === "umrahSubmission") {
                          // Exclude if price is 0, null, or undefined (price 1260 is already converted to null)
                          if (
                            price === 0 ||
                            !order.totalPrice ||
                            order.totalPrice === null
                          ) {
                            // Exclude from eligible orders if price is missing
                            return false;
                          }
                        }

                        // For umrah submissions, also check the original status field
                        const isUmrahSubmission =
                          order.orderType === "umrahSubmission";
                        const isApproved = isUmrahSubmission
                          ? order.status === "approved" ||
                            order.status === "completed"
                          : false;
                        const isCompleted =
                          order.orderStatus === "completed" ||
                          (isUmrahSubmission && isApproved);

                        if (commissionApplyWhen === "new") {
                          // For "new" orders: orders that are paid but not fully completed
                          // These are orders waiting for admin approval
                          // Includes: paid/pending_review but NOT completed
                          const isPaidButNotCompleted =
                            (order.paymentStatus === "paid" ||
                              order.paymentStatus === "pending_review") &&
                            !isCompleted;

                          return isPaidButNotCompleted;
                        } else if (commissionApplyWhen === "completed") {
                          // For "completed" orders: fully completed orders only
                          // Order must have orderStatus === "completed" (admin approved)
                          // For umrah submissions, check status === "approved"

                          return isCompleted;
                        } else if (commissionApplyWhen === "paid") {
                          // Handle legacy "paid" option - include all paid orders (including completed)
                          const isPaid =
                            order.paymentStatus === "paid" ||
                            order.paymentStatus === "pending_review" ||
                            isCompleted;
                          return isPaid;
                        }
                        // Default: include all orders if setting is not recognized
                        return true;
                      })
                      .slice(0, 10);

                    return validOrders.length > 0 ? (
                      validOrders.map((order) => {
                        // Check if price is missing for umrah submissions
                        // Note: Price 1260 is already converted to null in fetchOrders
                        const price =
                          parseFloat(order.totalPrice) ||
                          parseFloat(order.price) ||
                          0;
                        // Consider price as missing if it's 0, null, or undefined
                        // (price 1260 is already converted to null, so we don't need to check for 1260 here)
                        const hasPrice =
                          price > 0 &&
                          order.totalPrice &&
                          order.totalPrice !== null;
                        const isUmrahWithoutPrice =
                          order.orderType === "umrahSubmission" && !hasPrice;

                        // Determine display name for the order
                        // Priority: productName > productId > flight search default > "طلب بدون اسم" + order.id
                        let displayName = order.productName;
                        if (!displayName && order.productId) {
                          displayName = order.productId;
                        }
                        if (!displayName && order.productType === "flight_search") {
                          displayName = "طلب رحلة طيران";
                        }
                        if (!displayName) {
                          displayName = `طلب بدون اسم (${order.id.substring(
                            0,
                            8
                          )}...)`;
                        }

                        return (
                          <div
                            key={order.id}
                            className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                              isUmrahWithoutPrice
                                ? "bg-yellow-50 border-2 border-yellow-300 hover:bg-yellow-100"
                                : "bg-gray-50 hover:bg-gray-100"
                            }`}
                          >
                            <div className="flex flex-col gap-2 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-gray-700 font-medium">
                                  {displayName}
                                </span>
                                {isUmrahWithoutPrice && (
                                  <span className="text-xs text-yellow-700 font-semibold">
                                    ⚠️ يرجى إضافة السعر
                                  </span>
                                )}
                              </div>
                              {isUmrahWithoutPrice && (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="number"
                                    placeholder="أدخل السعر (SAR)"
                                    min="0"
                                    step="0.01"
                                    className="px-3 py-1 border border-yellow-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent w-32"
                                    onClick={(e) => e.stopPropagation()}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        handleUpdateUmrahPrice(
                                          order.id,
                                          e.target.value
                                        );
                                      }
                                    }}
                                    onBlur={(e) => {
                                      if (e.target.value) {
                                        handleUpdateUmrahPrice(
                                          order.id,
                                          e.target.value
                                        );
                                      }
                                    }}
                                  />
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const input = e.target
                                        .closest("div")
                                        .querySelector("input");
                                      if (input && input.value) {
                                        handleUpdateUmrahPrice(
                                          order.id,
                                          input.value
                                        );
                                      }
                                    }}
                                    className="px-3 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm cursor-pointer"
                                  >
                                    حفظ
                                  </button>
                                </div>
                              )}
                            </div>
                            <span
                              className={`text-sm ${
                                isUmrahWithoutPrice
                                  ? "text-yellow-700 font-semibold"
                                  : "text-gray-600"
                              }`}
                            >
                              {hasPrice
                                ? `${formatPrice(price)} SAR`
                                : "غير محدد"}
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-gray-500 text-center py-4">
                        لا توجد طلبات
                      </p>
                    );
                  })()
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    لا توجد طلبات
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Button */}
            <button
              onClick={() => navigate("/admin/affiliate-marketing")}
              className="w-full px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors cursor-pointer font-semibold"
            >
              ملف المسوق
            </button>

            {/* Personal Information */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">
                  البيانات الشخصية
                </h3>
                <button
                  onClick={() =>
                    setEditingField(
                      editingField === "personal" ? null : "personal"
                    )
                  }
                  className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700 cursor-pointer"
                >
                  <FaEdit />
                </button>
              </div>
              {editingField === "personal" ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      الاسم
                    </label>
                    <input
                      type="text"
                      value={editValues.name}
                      onChange={(e) =>
                        setEditValues({ ...editValues, name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      رقم الهاتف
                    </label>
                    <input
                      type="text"
                      value={editValues.phone}
                      onChange={(e) =>
                        setEditValues({ ...editValues, phone: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      الدولة
                    </label>
                    <input
                      type="text"
                      value={editValues.country}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          country: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleUpdateField("personal")}
                      className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
                    >
                      حفظ
                    </button>
                    <button
                      onClick={() => setEditingField(null)}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-gray-700">
                    <FaPhone className="text-gray-500" />
                    <span>
                      {marketer.phone || marketer.phoneNumber || "غير محدد"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-700">
                    <FaGlobe className="text-gray-500" />
                    <span>الدولة: {marketer.country || "غير محدد"}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Account Settings */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">
                إعدادات حساب التسويق
              </h3>
              <button
                onClick={handleBlockMarketer}
                className="w-full px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <FaBan />
                <span>
                  {marketer.isActive ? "حظر المسوق" : "إلغاء حظر المسوق"}
                </span>
              </button>
            </div>

            {/* Commission */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">العمولة</h3>
                <button
                  onClick={() =>
                    setEditingField(
                      editingField === "commission" ? null : "commission"
                    )
                  }
                  className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700 cursor-pointer"
                >
                  <FaEdit />
                </button>
              </div>
              {editingField === "commission" ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      نوع العمولة
                    </label>
                    <select
                      value={editValues.commissionType}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          commissionType: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                    >
                      <option value="percentage">نسبة مئوية</option>
                      <option value="fixed">مبلغ ثابت</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      قيمة العمولة
                    </label>
                    <input
                      type="number"
                      value={editValues.commissionValue}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          commissionValue: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      تطبيق العمولة
                    </label>
                    <select
                      value={editValues.commissionApplyOn}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          commissionApplyOn: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                    >
                      <option value="total">
                        إجمالي الطلب بدون الضريبة والشحن
                      </option>
                      <option value="subtotal">المجموع الفرعي</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      تطبيق العمولة عند حالة طلب
                    </label>
                    <select
                      value={editValues.commissionApplyWhen}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          commissionApplyWhen: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
                    >
                      <option value="new">جديد</option>
                      <option value="completed">مكتمل</option>
                    </select>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleUpdateField("commission")}
                      className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
                    >
                      حفظ
                    </button>
                    <button
                      onClick={() => setEditingField(null)}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-sm text-gray-700">
                  <p>
                    نوع العمولة:{" "}
                    {editValues.commissionType === "percentage"
                      ? "نسبة مئوية"
                      : "مبلغ ثابت"}
                  </p>
                  <p>
                    قيمة العمولة: {editValues.commissionValue || 0}{" "}
                    {editValues.commissionType === "percentage" ? "%" : "SAR"}
                  </p>
                  <p>
                    تطبيق العمولة:{" "}
                    {editValues.commissionApplyOn === "total"
                      ? "إجمالي الطلب بدون الضريبة والشحن"
                      : "المجموع الفرعي"}
                  </p>
                  <p>
                    تطبيق العمولة عند حالة طلب:{" "}
                    {editValues.commissionApplyWhen === "new"
                      ? "جديد"
                      : "مكتمل"}
                  </p>
                </div>
              )}
            </div>

            {/* Discount */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">الخصم</h3>
                <button
                  onClick={() =>
                    setEditingField(
                      editingField === "discount" ? null : "discount"
                    )
                  }
                  className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700 cursor-pointer"
                >
                  <FaEdit />
                </button>
              </div>
              {editingField === "discount" ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      الكوبون المستخدم
                    </label>
                    <input
                      type="text"
                      value={editValues.couponCode}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          couponCode: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleUpdateField("discount")}
                      className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
                    >
                      حفظ
                    </button>
                    <button
                      onClick={() => setEditingField(null)}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-gray-700">
                  <p>الكوبون المستخدم: {editValues.couponCode || "لا يوجد"}</p>
                </div>
              )}
            </div>

            {/* Links */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">الروابط</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    رابط مبيعات المسوق
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={links.salesLink}
                      readOnly
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                    />
                    <button
                      onClick={() => copyToClipboard(links.salesLink)}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                      title="نسخ"
                    >
                      <FaCopy />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    رابط تقرير التسويق
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={links.reportLink}
                      readOnly
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                    />
                    <button
                      onClick={() => copyToClipboard(links.reportLink)}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                      title="نسخ"
                    >
                      <FaCopy />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    رابط صفحة الهبوط للتفصيل النهائي
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={links.landingLink}
                      readOnly
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                    />
                    <button
                      onClick={() => copyToClipboard(links.landingLink)}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                      title="نسخ"
                    >
                      <FaCopy />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminAffiliateDetails;
