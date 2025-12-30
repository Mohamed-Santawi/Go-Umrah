import React, { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";

const AdminDiscountCodes = () => {
  const [codes, setCodes] = useState([]);
  const [affiliates, setAffiliates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([
    "الفنادق",
    "الطيران",
    "المتجر",
  ]);
  const [newCategory, setNewCategory] = useState("");
  const [form, setForm] = useState({
    code: "",
    type: "percent",
    value: "",
    categories: [], // Changed to array for multiple categories
    isAffiliateLinked: false,
    affiliateId: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fixingBookings, setFixingBookings] = useState(false);
  const [fixProgress, setFixProgress] = useState({ current: 0, total: 0, fixed: 0 });

  const fetchCodes = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, "discountCodes"));
    setCodes(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));

    // Fetch affiliates to link discount codes
    try {
      const affiliatesSnap = await getDocs(collection(db, "affiliates"));
      setAffiliates(affiliatesSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error("Error fetching affiliates:", err);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchCodes();
  }, []);

  // Get affiliate info for a discount code
  const getAffiliateInfo = (codeId) => {
    return affiliates.find((aff) => aff.couponCode === codeId || aff.affiliateCode === codeId);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === "checkbox") {
      setForm((f) => ({
        ...f,
        [name]: checked,
        // If unchecking affiliate, clear affiliateId
        affiliateId: checked ? f.affiliateId : ""
      }));
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const handleAffiliateSelect = (e) => {
    const affiliateId = e.target.value;
    if (!affiliateId) {
      setForm((f) => ({
        ...f,
        affiliateId: "",
        value: "",
        type: "percent",
        code: "" // Clear code when affiliate is deselected
      }));
      return;
    }

    const affiliate = affiliates.find((aff) => aff.id === affiliateId);
    if (affiliate) {
      // Auto-fill code from affiliate's couponCode or affiliateCode
      const autoCode = affiliate.couponCode || affiliate.affiliateCode || affiliateId;

      setForm((f) => ({
        ...f,
        affiliateId: affiliateId,
        type: affiliate.commissionType === "percentage" ? "percent" : "fixed",
        value: affiliate.commissionValue || affiliate.commissionRate || 0,
        code: autoCode, // Auto-fill code
      }));
    }
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    if (categories.includes(newCategory.trim())) return;
    setCategories((prev) => [...prev, newCategory.trim()]);
    setNewCategory("");
  };

  const handleDeleteCategory = (cat) => {
    // Remove from form categories if selected
    setForm((f) => ({
      ...f,
      categories: f.categories.filter((c) => c !== cat),
    }));
    // Remove from available categories list
    setCategories((prev) => prev.filter((c) => c !== cat));
  };

  const handleCategoryToggle = (cat) => {
    setForm((f) => {
      if (f.categories.includes(cat)) {
        // Remove category
        return { ...f, categories: f.categories.filter((c) => c !== cat) };
      } else {
        // Add category
        return { ...f, categories: [...f.categories, cat] };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // If affiliate linked, don't require manual value input
    if (!form.code || (!form.isAffiliateLinked && !form.value) || !form.categories || form.categories.length === 0) {
      setError("جميع الحقول مطلوبة ويجب اختيار قسم واحد على الأقل");
      return;
    }

    if (form.isAffiliateLinked && !form.affiliateId) {
      setError("يرجى اختيار المسوق المرتبط");
      return;
    }

    try {
      let discountValue = Number(form.value);
      let discountType = form.type;

      // If affiliate linked, fetch latest commission value from affiliate
      if (form.isAffiliateLinked && form.affiliateId) {
        const affiliate = affiliates.find((aff) => aff.id === form.affiliateId);
        if (affiliate) {
          discountType = affiliate.commissionType === "percentage" ? "percent" : "fixed";
          discountValue = affiliate.commissionValue || affiliate.commissionRate || 0;
        }
      }

      const discountData = {
        type: discountType,
        value: discountValue,
        categories: form.categories,
      };

      // Add affiliate info if linked
      if (form.isAffiliateLinked && form.affiliateId) {
        const affiliate = affiliates.find((aff) => aff.id === form.affiliateId);
        discountData.affiliateId = form.affiliateId;
        discountData.affiliateName = affiliate?.name || "";
      } else {
        // Remove affiliate link if unchecked
        discountData.affiliateId = null;
        discountData.affiliateName = null;
      }

      if (editingId) {
        await updateDoc(doc(db, "discountCodes", editingId), discountData);
        setSuccess("تم تحديث الكود بنجاح");
      } else {
        await setDoc(doc(db, "discountCodes", form.code), {
          ...discountData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        setSuccess("تمت إضافة الكود بنجاح");
      }
      setForm({
        code: "",
        type: "percent",
        value: "",
        categories: [],
        isAffiliateLinked: false,
        affiliateId: "",
      });
      setEditingId(null);
      fetchCodes();
    } catch {
      setError("حدث خطأ. حاول مرة أخرى");
    }
  };

  const handleEdit = (code) => {
    // Handle backward compatibility: if category is string, convert to array
    let codeCategories = [];
    if (code.categories && Array.isArray(code.categories)) {
      codeCategories = code.categories;
    } else if (code.category) {
      // Old format: single category string
      codeCategories = [code.category];
    }

    const isAffiliateLinked = !!code.affiliateId;
    const affiliateId = code.affiliateId || "";

    // If affiliate-linked, fetch latest commission value from affiliate
    let discountValue = code.value;
    let discountType = code.type;
    if (isAffiliateLinked && affiliateId) {
      const affiliate = affiliates.find((aff) => aff.id === affiliateId);
      if (affiliate) {
        discountType = affiliate.commissionType === "percentage" ? "percent" : "fixed";
        discountValue = affiliate.commissionValue || affiliate.commissionRate || 0;
      }
    }

    setForm({
      code: code.id,
      type: discountType,
      value: discountValue,
      categories: codeCategories,
      isAffiliateLinked: isAffiliateLinked,
      affiliateId: affiliateId,
    });
    setEditingId(code.id);
  };

  const handleDelete = async (id) => {
    // Check if code is linked to affiliate
    const code = codes.find((c) => c.id === id);
    if (code && code.affiliateId) {
      setError("لا يمكن حذف كود الخصم المرتبط بمسوق. يجب إلغاء ربطه بالمسوق أولاً.");
      return;
    }

    if (!window.confirm("هل أنت متأكد من حذف الكود؟")) return;
    await deleteDoc(doc(db, "discountCodes", id));
    fetchCodes();
  };

  // Fix existing bookings that used discount codes but weren't linked to affiliates
  const handleFixExistingBookings = async () => {
    if (!window.confirm("هل تريد تحديث جميع الطلبات التي استخدمت أكواد خصم مرتبطة بمسوقين؟\n\nسيتم تحديث الطلبات التي لديها كود خصم ولكن لا تحتوي على معرف المسوق.")) {
      return;
    }

    setFixingBookings(true);
    setFixProgress({ current: 0, total: 0, fixed: 0 });
    setError("");
    setSuccess("");

    try {
      // Get all bookings with couponCode but no affiliateId
      const bookingsRef = collection(db, "bookings");
      const bookingsSnapshot = await getDocs(bookingsRef);

      // Get all bookings with couponCode
      const allBookings = bookingsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

      // Filter bookings that need fixing:
      // 1. Has couponCode but no affiliateId
      // 2. Has couponCode and affiliateId, but we should verify the link is correct
      const bookingsToFix = allBookings.filter((booking) => {
        if (!booking.couponCode) return false;
        // Include if no affiliateId, or if we want to verify existing links
        return !booking.affiliateId;
      });

      // Also check bookings with couponCode that might have wrong affiliateId
      const bookingsToVerify = allBookings.filter((booking) => {
        if (!booking.couponCode || !booking.affiliateId) return false;
        // We'll verify these too
        return true;
      });

      // Also check bookings that have discountInfo but no couponCode (from old bookings)
      const bookingsWithDiscountInfoOnly = allBookings.filter((booking) => {
        return booking.discountInfo && !booking.couponCode;
      });

      // Check flight orders without affiliateId (they might have been created with affiliate link but affiliateId wasn't saved)
      const flightOrdersWithoutAffiliate = allBookings.filter((booking) => {
        return booking.productType === "flight_search" && !booking.affiliateId;
      });

      console.log(`Found ${bookingsToFix.length} bookings to fix (no affiliateId):`, bookingsToFix.map(b => ({ id: b.id, couponCode: b.couponCode })));
      console.log(`Found ${bookingsToVerify.length} bookings to verify (has affiliateId):`, bookingsToVerify.map(b => ({ id: b.id, couponCode: b.couponCode, affiliateId: b.affiliateId })));
      console.log(`Found ${bookingsWithDiscountInfoOnly.length} bookings with discountInfo but no couponCode:`, bookingsWithDiscountInfoOnly.map(b => ({ id: b.id, discountInfo: b.discountInfo })));
      console.log(`Found ${flightOrdersWithoutAffiliate.length} flight orders without affiliateId:`, flightOrdersWithoutAffiliate.map(b => ({ id: b.id, productType: b.productType, userId: b.userId })));

      // Combine all lists for processing
      const allBookingsToProcess = [...bookingsToFix, ...bookingsToVerify, ...bookingsWithDiscountInfoOnly];
      setFixProgress({ current: 0, total: allBookingsToProcess.length, fixed: 0 });

      let fixedCount = 0;
      let notFoundCount = 0;
      const details = [];

      for (let i = 0; i < allBookingsToProcess.length; i++) {
        const booking = allBookingsToProcess[i];
        setFixProgress({ current: i + 1, total: allBookingsToProcess.length, fixed: fixedCount });

        try {
          // Handle bookings with discountInfo but no couponCode
          if (booking.discountInfo && !booking.couponCode) {
            const discountInfo = booking.discountInfo;
            let discountCodeToUse = null;

            // First, check if discountInfo has a code field
            if (discountInfo.code) {
              discountCodeToUse = discountInfo.code;
              console.log(`Booking ${booking.id} has discountInfo.code: ${discountCodeToUse}`);
            } else {
              // If no code field, try to find matching discount code by properties
              console.log(`Booking ${booking.id} has discountInfo but no code field. Searching for matching discount code...`);
              console.log(`discountInfo:`, discountInfo);

              try {
                const discountCodesRef = collection(db, "discountCodes");
                const discountCodesSnapshot = await getDocs(discountCodesRef);

                // Try to find a discount code that matches the discountInfo properties
                const matchingCode = discountCodesSnapshot.docs.find((doc) => {
                  const codeData = doc.data();
                  // Match by type and value
                  const typeMatches = codeData.type === discountInfo.type ||
                                     (codeData.type === "percent" && discountInfo.type === "percentage") ||
                                     (codeData.type === "fixed" && discountInfo.type === "fixed");
                  const valueMatches = parseFloat(codeData.value) === parseFloat(discountInfo.value) ||
                                      parseFloat(codeData.value) === parseFloat(discountInfo.discountValue);

                  return typeMatches && valueMatches;
                });

                if (matchingCode) {
                  discountCodeToUse = matchingCode.id;
                  console.log(`Found matching discount code: ${discountCodeToUse} for booking ${booking.id}`);
                } else {
                  console.log(`No matching discount code found for booking ${booking.id}`);
                  notFoundCount++;
                  details.push(`لم يتم العثور على كود خصم مطابق للطلب ${booking.id} (type: ${discountInfo.type}, value: ${discountInfo.value || discountInfo.discountValue})`);
                  continue;
                }
              } catch (searchErr) {
                console.error(`Error searching for matching discount code:`, searchErr);
                notFoundCount++;
                details.push(`خطأ في البحث عن كود خصم للطلب ${booking.id}: ${searchErr.message}`);
                continue;
              }
            }

            // Now process the discount code
            if (discountCodeToUse) {
              const discountCodeRef = doc(db, "discountCodes", discountCodeToUse);
              const discountCodeDoc = await getDoc(discountCodeRef);

              if (discountCodeDoc.exists()) {
                const discountCodeData = discountCodeDoc.data();
                if (discountCodeData.affiliateId) {
                  const affiliateRef = doc(db, "affiliates", discountCodeData.affiliateId);
                  const affiliateDoc = await getDoc(affiliateRef);

                  if (affiliateDoc.exists()) {
                    const affiliateData = affiliateDoc.data();
                    await updateDoc(doc(db, "bookings", booking.id), {
                      couponCode: discountCodeToUse,
                      affiliateId: discountCodeData.affiliateId,
                      affiliateCode: affiliateData.affiliateCode || null,
                      updatedAt: new Date().toISOString(),
                    });
                    fixedCount++;
                    details.push(`تم تحديث الطلب ${booking.id} (أضيف couponCode: ${discountCodeToUse}) → مسوق: ${affiliateData.name || discountCodeData.affiliateId}`);
                  } else {
                    console.log(`Affiliate ${discountCodeData.affiliateId} not found for discount code ${discountCodeToUse}`);
                    notFoundCount++;
                    details.push(`لم يتم العثور على المسوق ${discountCodeData.affiliateId} للطلب ${booking.id}`);
                  }
                } else {
                  console.log(`Discount code ${discountCodeToUse} has no affiliateId`);
                  notFoundCount++;
                  details.push(`كود الخصم ${discountCodeToUse} غير مرتبط بمسوق للطلب ${booking.id}`);
                }
              } else {
                console.log(`Discount code ${discountCodeToUse} not found in database`);
                notFoundCount++;
                details.push(`كود الخصم ${discountCodeToUse} غير موجود في قاعدة البيانات للطلب ${booking.id}`);
              }
            }
            continue; // Skip to next booking
          }

          // Handle flight orders without affiliateId - check user's affiliate info
          if (booking.productType === "flight_search" && !booking.affiliateId && booking.userId) {
            try {
              console.log(`Processing flight order ${booking.id} for user ${booking.userId}`);

              // Check user's document for affiliateId
              const userRef = doc(db, "users", booking.userId);
              const userDoc = await getDoc(userRef);

              if (userDoc.exists()) {
                const userData = userDoc.data();
                if (userData.affiliateId && userData.affiliateCode) {
                  // Link flight order to user's affiliate
                  await updateDoc(doc(db, "bookings", booking.id), {
                    affiliateId: userData.affiliateId,
                    affiliateCode: userData.affiliateCode,
                    updatedAt: new Date().toISOString(),
                  });

                  // Get affiliate name for logging
                  const affiliateRef = doc(db, "affiliates", userData.affiliateId);
                  const affiliateDoc = await getDoc(affiliateRef);
                  const affiliateName = affiliateDoc.exists() ? affiliateDoc.data().name : userData.affiliateId;

                  fixedCount++;
                  details.push(`تم ربط طلب الطيران ${booking.id} بالمسوق: ${affiliateName} (من بيانات المستخدم)`);
                  continue; // Skip to next booking
                }
              }

              // If user doesn't have affiliateId, check guest session
              if (!userData?.affiliateId) {
                const sessionId = typeof window !== "undefined" ? localStorage.getItem("guestSessionId") : null;
                if (sessionId) {
                  const sessionRef = doc(db, "guestSessions", sessionId);
                  const sessionDoc = await getDoc(sessionRef);

                  if (sessionDoc.exists()) {
                    const sessionData = sessionDoc.data();
                    if (sessionData.affiliateId && sessionData.affiliateCode) {
                      await updateDoc(doc(db, "bookings", booking.id), {
                        affiliateId: sessionData.affiliateId,
                        affiliateCode: sessionData.affiliateCode,
                        updatedAt: new Date().toISOString(),
                      });

                      const affiliateRef = doc(db, "affiliates", sessionData.affiliateId);
                      const affiliateDoc = await getDoc(affiliateRef);
                      const affiliateName = affiliateDoc.exists() ? affiliateDoc.data().name : sessionData.affiliateId;

                      fixedCount++;
                      details.push(`تم ربط طلب الطيران ${booking.id} بالمسوق: ${affiliateName} (من جلسة الضيف)`);
                      continue;
                    }
                  }
                }
              }

              // If no affiliate found, log it
              console.log(`No affiliate found for flight order ${booking.id} (userId: ${booking.userId})`);
              notFoundCount++;
              details.push(`لم يتم العثور على مسوق لطلب الطيران ${booking.id} (المستخدم: ${booking.userId || booking.userName || "غير محدد"})`);
            } catch (flightErr) {
              console.error(`Error processing flight order ${booking.id}:`, flightErr);
              notFoundCount++;
              details.push(`خطأ في معالجة طلب الطيران ${booking.id}: ${flightErr.message}`);
            }
            continue; // Skip to next booking
          }

          // Skip if no couponCode
          if (!booking.couponCode) {
            continue;
          }

          console.log(`Processing booking ${booking.id} with couponCode: ${booking.couponCode}`);

          // Check if discount code exists and has affiliateId
          const discountCodeRef = doc(db, "discountCodes", booking.couponCode);
          const discountCodeDoc = await getDoc(discountCodeRef);

          if (discountCodeDoc.exists()) {
            const discountCodeData = discountCodeDoc.data();
            console.log(`Discount code ${booking.couponCode} data:`, discountCodeData);

            if (discountCodeData.affiliateId) {
              // Get affiliate data
              const affiliateRef = doc(db, "affiliates", discountCodeData.affiliateId);
              const affiliateDoc = await getDoc(affiliateRef);

              if (affiliateDoc.exists()) {
                const affiliateData = affiliateDoc.data();
                const affiliateCode = affiliateData.affiliateCode || null;

                // Check if booking already has the correct affiliateId
                if (booking.affiliateId === discountCodeData.affiliateId) {
                  console.log(`Booking ${booking.id} already has correct affiliateId: ${discountCodeData.affiliateId}`);
                  // Still update to ensure affiliateCode is set
                  if (booking.affiliateCode !== affiliateCode) {
                    await updateDoc(doc(db, "bookings", booking.id), {
                      affiliateCode: affiliateCode,
                      updatedAt: new Date().toISOString(),
                    });
                    fixedCount++;
                    details.push(`تم تحديث affiliateCode للطلب ${booking.id} (كود: ${booking.couponCode})`);
                  }
                } else {
                  console.log(`Updating booking ${booking.id} with affiliateId: ${discountCodeData.affiliateId}, affiliateCode: ${affiliateCode}`);

                  // Update booking with affiliateId and affiliateCode
                  await updateDoc(doc(db, "bookings", booking.id), {
                    affiliateId: discountCodeData.affiliateId,
                    affiliateCode: affiliateCode,
                    updatedAt: new Date().toISOString(),
                  });

                  fixedCount++;
                  details.push(`تم تحديث الطلب ${booking.id} (كود: ${booking.couponCode}) → مسوق: ${affiliateData.name || discountCodeData.affiliateId}`);
                }
              } else {
                console.log(`Affiliate ${discountCodeData.affiliateId} not found`);
                notFoundCount++;
                details.push(`لم يتم العثور على المسوق ${discountCodeData.affiliateId} للطلب ${booking.id}`);
              }
            } else {
              console.log(`Discount code ${booking.couponCode} has no affiliateId`);
              notFoundCount++;
              details.push(`كود الخصم ${booking.couponCode} غير مرتبط بمسوق`);
            }
          } else {
            // Discount code doesn't exist, try to find affiliate by couponCode
            console.log(`Discount code ${booking.couponCode} not found, searching affiliates by couponCode`);
            try {
              const affiliatesRef = collection(db, "affiliates");
              const q = query(affiliatesRef, where("couponCode", "==", booking.couponCode));
              const snapshot = await getDocs(q);

              if (!snapshot.empty) {
                const affiliateDoc = snapshot.docs[0];
                const affiliateData = affiliateDoc.data();
                const affiliateId = affiliateDoc.id;
                const affiliateCode = affiliateData.affiliateCode || null;

                console.log(`Found affiliate by couponCode: ${affiliateId}, updating booking ${booking.id}`);

                await updateDoc(doc(db, "bookings", booking.id), {
                  affiliateId: affiliateId,
                  affiliateCode: affiliateCode,
                  updatedAt: new Date().toISOString(),
                });

                fixedCount++;
                details.push(`تم تحديث الطلب ${booking.id} (كود: ${booking.couponCode}) → مسوق: ${affiliateData.name || affiliateId}`);
              } else {
                console.log(`No affiliate found with couponCode: ${booking.couponCode}`);
                notFoundCount++;
                details.push(`لم يتم العثور على مسوق بكود ${booking.couponCode} للطلب ${booking.id}`);
              }
            } catch (err) {
              console.error(`Error finding affiliate for booking ${booking.id}:`, err);
              notFoundCount++;
              details.push(`خطأ في البحث عن مسوق للطلب ${booking.id}: ${err.message}`);
            }
          }
        } catch (err) {
          console.error(`Error fixing booking ${booking.id}:`, err);
          notFoundCount++;
          details.push(`خطأ في تحديث الطلب ${booking.id}: ${err.message}`);
        }

        // Add small delay to avoid overwhelming Firestore
        if (i % 10 === 0 && i > 0) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      setFixProgress({ current: allBookingsToProcess.length, total: allBookingsToProcess.length, fixed: fixedCount });

      // Show detailed results
      const resultMessage = `تم تحديث ${fixedCount} طلب بنجاح${notFoundCount > 0 ? `\n${notFoundCount} طلب لم يتم تحديثه` : ""}\n\nالتفاصيل:\n${details.join("\n")}`;

      if (fixedCount > 0) {
        setSuccess(resultMessage);
        console.log("Fix results:", details);
      } else {
        setError(`لم يتم تحديث أي طلبات${notFoundCount > 0 ? `\n\nالتفاصيل:\n${details.join("\n")}` : ""}`);
        console.log("No bookings fixed:", details);
      }
    } catch (err) {
      console.error("Error fixing bookings:", err);
      setError("حدث خطأ أثناء تحديث الطلبات: " + err.message);
    } finally {
      setFixingBookings(false);
      setTimeout(() => {
        setFixProgress({ current: 0, total: 0, fixed: 0 });
      }, 3000);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
            إدارة أكواد الخصم
          </h1>
          <div className="flex gap-2">
            <button
              onClick={handleFixExistingBookings}
              disabled={fixingBookings}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                fixingBookings
                  ? "bg-gray-400 text-white cursor-not-allowed"
                  : "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
              }`}
            >
              {fixingBookings ? (
                <>
                  جاري التحديث... ({fixProgress.current}/{fixProgress.total}) - تم تحديث {fixProgress.fixed}
                </>
              ) : (
                "تحديث الطلبات الموجودة"
              )}
            </button>
            <button
              onClick={async () => {
                try {
                  // Verify discount code links
                  const discountCodesRef = collection(db, "discountCodes");
                  const snapshot = await getDocs(discountCodesRef);
                  const codesWithAffiliates = snapshot.docs
                    .map((doc) => ({ id: doc.id, ...doc.data() }))
                    .filter((code) => code.affiliateId);

                  // Check ALL bookings (not just those without affiliateId)
                  const bookingsRef = collection(db, "bookings");
                  const bookingsSnapshot = await getDocs(bookingsRef);
                  const allBookings = bookingsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

                  // Find bookings with couponCode
                  const bookingsWithCoupon = allBookings.filter((b) => b.couponCode);
                  const bookingsNeedingFix = bookingsWithCoupon.filter((b) => !b.affiliateId);
                  const bookingsWithAffiliate = bookingsWithCoupon.filter((b) => b.affiliateId);

                  let message = "";
                  if (codesWithAffiliates.length > 0) {
                    message += `الأكواد المرتبطة بمسوقين (${codesWithAffiliates.length}):\n${codesWithAffiliates.map(c => `- ${c.id} → مسوق: ${c.affiliateName || c.affiliateId}`).join("\n")}\n\n`;
                  } else {
                    message += "لا توجد أكواد مرتبطة بمسوقين\n\n";
                  }

                  message += `إجمالي الطلبات مع كود خصم: ${bookingsWithCoupon.length}\n`;
                  message += `- طلبات مع مسوق: ${bookingsWithAffiliate.length}\n`;
                  message += `- طلبات بدون مسوق: ${bookingsNeedingFix.length}\n\n`;

                  if (bookingsNeedingFix.length > 0) {
                    message += `الطلبات التي تحتاج تحديث (${bookingsNeedingFix.length}):\n${bookingsNeedingFix.slice(0, 10).map(b => `- ${b.id} (كود: ${b.couponCode}, عميل: ${b.customerName || "غير محدد"})`).join("\n")}${bookingsNeedingFix.length > 10 ? `\n... و ${bookingsNeedingFix.length - 10} طلب آخر` : ""}`;
                  } else {
                    message += "جميع الطلبات محدثة ✓";
                  }

                  // Show bookings with MO12 specifically
                  const mo12Bookings = allBookings.filter((b) => b.couponCode === "MO12");
                  if (mo12Bookings.length > 0) {
                    message += `\n\nطلبات بكود MO12 (${mo12Bookings.length}):\n${mo12Bookings.map(b => `- ${b.id} (عميل: ${b.customerName || "غير محدد"}, مسوق: ${b.affiliateId || "لا يوجد"})`).join("\n")}`;
                  }

                  // Also check bookings without couponCode but might have discountInfo
                  const bookingsWithDiscountInfo = allBookings.filter((b) => {
                    return b.discountInfo && !b.couponCode;
                  });
                  if (bookingsWithDiscountInfo.length > 0) {
                    message += `\n\nطلبات مع discountInfo ولكن بدون couponCode (${bookingsWithDiscountInfo.length}):\n${bookingsWithDiscountInfo.slice(0, 5).map(b => `- ${b.id} (عميل: ${b.customerName || "غير محدد"})`).join("\n")}${bookingsWithDiscountInfo.length > 5 ? `\n... و ${bookingsWithDiscountInfo.length - 5} طلب آخر` : ""}`;
                  }

                  alert(message);
                } catch (err) {
                  alert("خطأ في التحقق: " + err.message);
                }
              }}
              className="px-4 py-2 rounded-lg font-medium bg-green-600 text-white hover:bg-green-700 cursor-pointer"
            >
              التحقق من الأكواد والطلبات
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="mb-8 space-y-4">
          {/* Affiliate Link Section - Moved to Top */}
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 cursor-pointer mb-3">
              <input
                type="checkbox"
                name="isAffiliateLinked"
                checked={form.isAffiliateLinked}
                onChange={handleChange}
                className="w-4 h-4 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)] cursor-pointer"
              />
              <span className="text-sm font-medium">ربط كود الخصم بمسوق</span>
            </label>
            {form.isAffiliateLinked && (
              <div className="mt-3 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <label className="block mb-2 text-sm font-medium text-purple-900">اختر المسوق</label>
                <select
                  value={form.affiliateId}
                  onChange={handleAffiliateSelect}
                  className="w-full p-2 border border-purple-300 rounded bg-white"
                >
                  <option value="">-- اختر مسوق --</option>
                  {affiliates.map((aff) => (
                    <option key={aff.id} value={aff.id}>
                      {aff.name || aff.email || aff.id} - {aff.commissionType === "percentage" ? `${aff.commissionValue || aff.commissionRate || 0}%` : `${aff.commissionValue || aff.commissionRate || 0} SAR`}
                    </option>
                  ))}
                </select>
                {form.affiliateId && (
                  <p className="mt-2 text-xs text-purple-700">
                    سيتم استخدام نسبة العمولة من المسوق المحدد تلقائياً
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block mb-1 font-medium">
              كود الخصم
              {form.isAffiliateLinked && form.affiliateId && (
                <span className="text-xs text-gray-500 mr-2">(يتم تعبئته تلقائياً من المسوق)</span>
              )}
            </label>
            <input
              name="code"
              value={form.code}
              onChange={handleChange}
              className={`w-full p-2 border rounded ${
                form.isAffiliateLinked && form.affiliateId
                  ? "bg-gray-100 cursor-not-allowed"
                  : ""
              }`}
              disabled={!!editingId || (form.isAffiliateLinked && form.affiliateId)}
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">
              نوع الخصم
              {form.isAffiliateLinked && form.affiliateId && (
                <span className="text-xs text-gray-500 mr-2">(يتم تعبئته تلقائياً من المسوق)</span>
              )}
            </label>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              disabled={form.isAffiliateLinked && form.affiliateId}
              className={`w-full p-2 border rounded ${
                form.isAffiliateLinked && form.affiliateId
                  ? "bg-gray-100 cursor-not-allowed"
                  : ""
              }`}
            >
              <option value="percent">نسبة مئوية (%)</option>
              <option value="fixed">مبلغ ثابت (ريال)</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">الأقسام (يمكن اختيار أكثر من قسم)</label>
            <div className="space-y-3">
              {/* Category checkboxes */}
              <div className="flex flex-wrap gap-3 p-3 border rounded bg-gray-50">
                {categories.map((cat) => (
                  <label
                    key={cat}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.categories.includes(cat)}
                      onChange={() => handleCategoryToggle(cat)}
                      className="w-4 h-4 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)]"
                    />
                    <span className="text-sm">{cat}</span>
                  </label>
                ))}
              </div>
              {/* Add new category */}
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="إضافة قسم جديد"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="p-2 border rounded flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="bg-gray-200 px-3 py-2 rounded cursor-pointer hover:bg-gray-300"
                >
                  إضافة
                </button>
              </div>
              {/* Selected categories display */}
              {form.categories.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  <span className="text-sm text-gray-600">الأقسام المختارة:</span>
                  {form.categories.map((cat) => (
                    <span
                      key={cat}
                      className="flex items-center bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded text-sm"
                    >
                      {cat}
                      <button
                        type="button"
                        className="ml-1 hover:text-gray-200 cursor-pointer"
                        onClick={() => handleCategoryToggle(cat)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div>
            <label className="block mb-1 font-medium">
              قيمة الخصم
              {form.isAffiliateLinked && form.affiliateId && (
                <span className="text-xs text-gray-500 mr-2">(يتم تعبئتها تلقائياً من المسوق)</span>
              )}
            </label>
            <input
              name="value"
              type="number"
              value={form.value}
              onChange={handleChange}
              disabled={form.isAffiliateLinked && form.affiliateId}
              className={`w-full p-2 border rounded ${
                form.isAffiliateLinked && form.affiliateId
                  ? "bg-gray-100 cursor-not-allowed"
                  : ""
              }`}
            />
          </div>
          <button
            type="submit"
            className="bg-[hsl(173,100%,25%)]  text-white px-6 py-2 rounded hover:bg-[hsl(173,100%,30%)] cursor-pointer"
          >
            {editingId ? "تحديث الكود" : "إضافة كود"}
          </button>
          {editingId && (
            <button
              type="button"
              className="ml-4 text-gray-600 underline cursor-pointer"
              onClick={() => {
                setEditingId(null);
                setForm({
                  code: "",
                  type: "percent",
                  value: "",
                  categories: [],
                  isAffiliateLinked: false,
                  affiliateId: "",
                });
              }}
            >
              إلغاء التعديل
            </button>
          )}
          {error && <div className="text-red-500 mt-2">{error}</div>}
          {success && <div className="text-green-600 mt-2">{success}</div>}
        </form>
        <h2 className="text-lg font-bold mb-4">جميع الأكواد</h2>
        {loading ? (
          <div>جاري التحميل...</div>
        ) : (
          <table className="w-full text-right border">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-2">الكود</th>
                <th className="p-2">النوع</th>
                <th className="p-2">القسم</th>
                <th className="p-2">القيمة</th>
                <th className="p-2">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {codes.map((code) => {
                const isAffiliateCode = !!code.affiliateId;
                const affiliateInfo = isAffiliateCode
                  ? affiliates.find((aff) => aff.id === code.affiliateId)
                  : null;

                return (
                  <tr key={code.id} className={`border-t ${isAffiliateCode ? 'bg-purple-50' : ''}`}>
                    <td className="p-2 font-mono">
                      {code.id}
                      {isAffiliateCode && affiliateInfo && (
                        <span className="mr-2 text-xs text-purple-600 font-semibold">
                          (مسوق: {affiliateInfo.name || code.affiliateName || code.affiliateId})
                        </span>
                      )}
                    </td>
                    <td className="p-2">
                      {code.type === "percent" ? "نسبة مئوية" : "مبلغ ثابت"}
                    </td>
                    <td className="p-2">
                      {code.categories && Array.isArray(code.categories)
                        ? code.categories.join(", ")
                        : code.category || "-"}
                    </td>
                    <td className="p-2">
                      {code.value}
                      {isAffiliateCode && (
                        <span className="mr-2 text-xs text-gray-500">
                          (من المسوق)
                        </span>
                      )}
                    </td>
                    <td className="p-2 space-x-2 space-x-reverse">
                      <div className="flex gap-2">
                        <button
                          className="text-blue-600 underline cursor-pointer"
                          onClick={() => handleEdit(code)}
                        >
                          تعديل
                        </button>
                        {!isAffiliateCode && (
                          <button
                            className="text-red-600 underline cursor-pointer"
                            onClick={() => handleDelete(code.id)}
                          >
                            حذف
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDiscountCodes;
