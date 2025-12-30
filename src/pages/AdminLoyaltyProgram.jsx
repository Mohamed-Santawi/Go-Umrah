import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { FaEdit, FaEye, FaPlus, FaTrash, FaTimes } from "react-icons/fa";
import { createUserWithEmailAndPassword, updateProfile, onAuthStateChanged } from "firebase/auth";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";

const AdminLoyaltyProgram = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState(false);
  const [pointsEarningEnabled, setPointsEarningEnabled] = useState(false);
  const [pointsPerAmount, setPointsPerAmount] = useState(10);
  const [pointsValidityDays, setPointsValidityDays] = useState(365);
  const [redemptionMethods, setRedemptionMethods] = useState([]);
  const [showEditPointsEarning, setShowEditPointsEarning] = useState(false);
  const [showEditValidity, setShowEditValidity] = useState(false);
  const [showAddRedemption, setShowAddRedemption] = useState(false);
  const [editingRedemption, setEditingRedemption] = useState(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [addingUser, setAddingUser] = useState(false);

  // Form states for redemption method
  const [redemptionForm, setRedemptionForm] = useState({
    name: "",
    pointsRequired: "",
    discountType: "percent", // percent or fixed
    discountValue: "",
    description: "",
  });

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
      loadLoyaltyProgram();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const loadLoyaltyProgram = async () => {
    try {
      setLoading(true);
      const loyaltyRef = doc(db, "loyaltyProgram", "settings");
      const loyaltyDoc = await getDoc(loyaltyRef);

      if (loyaltyDoc.exists()) {
        const data = loyaltyDoc.data();
        setIsActive(data.isActive || false);
        setPointsEarningEnabled(data.pointsEarningEnabled || false);
        setPointsPerAmount(data.pointsPerAmount || 10);
        setPointsValidityDays(data.pointsValidityDays || 365);
      }

      // Load redemption methods
      const redemptionRef = collection(db, "loyaltyRedemptionMethods");
      const redemptionSnapshot = await getDocs(redemptionRef);
      const methods = redemptionSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setRedemptionMethods(methods);
    } catch (error) {
      console.error("Error loading loyalty program:", error);

      // Check if it's a network/connection error
      if (
        error.code === "unavailable" ||
        error.message?.includes("offline") ||
        error.message?.includes("Failed to get document")
      ) {
        // Set default values when offline
        console.warn("Firestore is offline, using default values");
        setIsActive(false);
        setPointsEarningEnabled(false);
        setPointsPerAmount(10);
        setPointsValidityDays(365);
        setRedemptionMethods([]);
      } else {
        alert("حدث خطأ في تحميل بيانات برنامج الولاء");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async () => {
    if (!isActive && redemptionMethods.length === 0) {
      alert("يجب إضافة طريقة استبدال على الأقل قبل تفعيل البرنامج");
      return;
    }

    try {
      const loyaltyRef = doc(db, "loyaltyProgram", "settings");
      await setDoc(
        loyaltyRef,
        {
          isActive: !isActive,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setIsActive(!isActive);
    } catch (error) {
      console.error("Error updating loyalty program:", error);
      alert("حدث خطأ أثناء تحديث البرنامج");
    }
  };

  const handleTogglePointsEarning = async () => {
    try {
      const loyaltyRef = doc(db, "loyaltyProgram", "settings");
      await setDoc(
        loyaltyRef,
        {
          pointsEarningEnabled: !pointsEarningEnabled,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setPointsEarningEnabled(!pointsEarningEnabled);
    } catch (error) {
      console.error("Error updating points earning:", error);
      alert("حدث خطأ أثناء تحديث الإعدادات");
    }
  };

  const handleSavePointsEarning = async () => {
    if (pointsPerAmount <= 0) {
      alert("يجب أن تكون القيمة أكبر من صفر");
      return;
    }

    try {
      const loyaltyRef = doc(db, "loyaltyProgram", "settings");
      await setDoc(
        loyaltyRef,
        {
          pointsPerAmount: pointsPerAmount,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setShowEditPointsEarning(false);
      alert("تم حفظ الإعدادات بنجاح");
    } catch (error) {
      console.error("Error saving points earning:", error);
      alert("حدث خطأ أثناء حفظ الإعدادات");
    }
  };

  const handleSaveValidity = async () => {
    if (pointsValidityDays <= 0) {
      alert("يجب أن تكون الفترة أكبر من صفر");
      return;
    }

    try {
      const loyaltyRef = doc(db, "loyaltyProgram", "settings");
      await setDoc(
        loyaltyRef,
        {
          pointsValidityDays: pointsValidityDays,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setShowEditValidity(false);
      alert("تم حفظ الإعدادات بنجاح");
    } catch (error) {
      console.error("Error saving validity:", error);
      alert("حدث خطأ أثناء حفظ الإعدادات");
    }
  };

  const handleAddRedemption = async () => {
    if (redemptionMethods.length >= 10) {
      alert("يمكنك إضافة 10 طرق بحد أقصى");
      return;
    }

    if (
      !redemptionForm.name ||
      !redemptionForm.pointsRequired ||
      !redemptionForm.discountValue
    ) {
      alert("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    try {
      const redemptionRef = collection(db, "loyaltyRedemptionMethods");
      await addDoc(redemptionRef, {
        ...redemptionForm,
        pointsRequired: parseInt(redemptionForm.pointsRequired),
        discountValue: parseFloat(redemptionForm.discountValue),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      setRedemptionForm({
        name: "",
        pointsRequired: "",
        discountType: "percent",
        discountValue: "",
        description: "",
      });
      setShowAddRedemption(false);
      loadLoyaltyProgram();
      alert("تم إضافة طريقة الاستبدال بنجاح");
    } catch (error) {
      console.error("Error adding redemption method:", error);
      alert("حدث خطأ أثناء إضافة طريقة الاستبدال");
    }
  };

  const handleEditRedemption = async () => {
    if (
      !redemptionForm.name ||
      !redemptionForm.pointsRequired ||
      !redemptionForm.discountValue
    ) {
      alert("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    try {
      const redemptionRef = doc(
        db,
        "loyaltyRedemptionMethods",
        editingRedemption.id
      );
      await updateDoc(redemptionRef, {
        ...redemptionForm,
        pointsRequired: parseInt(redemptionForm.pointsRequired),
        discountValue: parseFloat(redemptionForm.discountValue),
        updatedAt: new Date().toISOString(),
      });

      setEditingRedemption(null);
      setRedemptionForm({
        name: "",
        pointsRequired: "",
        discountType: "percent",
        discountValue: "",
        description: "",
      });
      loadLoyaltyProgram();
      alert("تم تحديث طريقة الاستبدال بنجاح");
    } catch (error) {
      console.error("Error updating redemption method:", error);
      alert("حدث خطأ أثناء تحديث طريقة الاستبدال");
    }
  };

  const handleDeleteRedemption = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف طريقة الاستبدال هذه؟")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "loyaltyRedemptionMethods", id));
      loadLoyaltyProgram();
      alert("تم حذف طريقة الاستبدال بنجاح");
    } catch (error) {
      console.error("Error deleting redemption method:", error);
      alert("حدث خطأ أثناء حذف طريقة الاستبدال");
    }
  };

  const openEditRedemption = (method) => {
    setEditingRedemption(method);
    setRedemptionForm({
      name: method.name || "",
      pointsRequired: method.pointsRequired?.toString() || "",
      discountType: method.discountType || "percent",
      discountValue: method.discountValue?.toString() || "",
      description: method.description || "",
    });
    setShowAddRedemption(true);
  };

  const handleAddUser = async () => {
    // Validate form
    if (!userForm.name || !userForm.email || !userForm.phone) {
      alert("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userForm.email)) {
      alert("يرجى إدخال بريد إلكتروني صحيح");
      return;
    }

    try {
      setAddingUser(true);

      // Generate a random password (12 characters: letters, numbers, and special chars)
      const generateRandomPassword = () => {
        const chars =
          "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        let password = "";
        for (let i = 0; i < 12; i++) {
          password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
      };

      const randomPassword = generateRandomPassword();

      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        userForm.email,
        randomPassword
      );

      // Update profile with display name
      await updateProfile(userCredential.user, {
        displayName: userForm.name,
      });

      // Save user data to Firestore
      const userRef = doc(db, "users", userCredential.user.uid);
      await setDoc(userRef, {
        displayName: userForm.name,
        email: userForm.email,
        phoneNumber: userForm.phone,
        phone: userForm.phone,
        emailVerified: false,
        disabled: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Initialize loyalty points for the user
      const loyaltyPointsRef = doc(
        db,
        "loyaltyPoints",
        userCredential.user.uid
      );
      await setDoc(loyaltyPointsRef, {
        userId: userCredential.user.uid,
        totalPoints: 0,
        availablePoints: 0,
        usedPoints: 0,
        pointsHistory: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      alert("تم إضافة العميل بنجاح وتم تفعيل برنامج الولاء له");

      // Reset form and close modal
      setUserForm({ name: "", email: "", phone: "" });
      setShowAddUserModal(false);
    } catch (error) {
      console.error("Error adding user:", error);
      let errorMessage = "حدث خطأ أثناء إضافة العميل";

      if (error.code === "auth/email-already-in-use") {
        errorMessage = "البريد الإلكتروني مستخدم بالفعل";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "البريد الإلكتروني غير صحيح";
      }

      alert(errorMessage);
    } finally {
      setAddingUser(false);
    }
  };

  // Calculate statistics (placeholder - you'll need to implement actual calculations)
  const stats = {
    discountOperations: 0,
    customersWithPoints: 0,
    totalPointsEarned: 0,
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
        {/* Header Section with Add User Button */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
            برنامج الولاء
          </h1>
          <button
            onClick={() => setShowAddUserModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
          >
            <FaPlus />
            <span>إضافة عميل</span>
          </button>
        </div>

        {/* Analytics Section */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">التحليلات</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-gray-600 text-sm mb-2">عدد عمليات الخصم</h3>
              <p className="text-3xl font-bold text-gray-800">
                {stats.discountOperations}
              </p>
              <p className="text-gray-500 text-sm mt-1">0 عم</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-gray-600 text-sm mb-2">
                عدد العملاء الحاصلين على نقاط
              </h3>
              <p className="text-3xl font-bold text-gray-800">
                {stats.customersWithPoints}
              </p>
              <p className="text-gray-500 text-sm mt-1">0 ميل</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-gray-600 text-sm mb-2">النقاط المكتسبة</h3>
              <p className="text-3xl font-bold text-gray-800">
                {stats.totalPointsEarned}
              </p>
              <p className="text-gray-500 text-sm mt-1">
                0 نقطة مطلقة على اجمالي الطلبات
              </p>
            </div>
          </div>
        </div>

        {/* Loyalty Program Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            برنامج الولاء
          </h2>
          <p className="text-gray-600 mb-4">
            هو برنامج يمكن عملائك من الحصول على نقاط ولاء بعد الشراء من متجرك
          </p>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={handleToggleActive}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
              </label>
              <span className="text-gray-700">
                تفعيل برنامج الولاء في متجرك
              </span>
            </div>
            <span
              className={`text-sm ${
                isActive ? "text-green-600" : "text-gray-500"
              }`}
            >
              {isActive ? "برنامج الولاء مفعل" : "برنامج الولاء غير مفعل"}
            </span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate("/admin/loyalty-products")}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
            >
              <FaEdit />
              <span>كسب منتجات نقاط الولاء</span>
            </button>
            <button
              onClick={() => navigate("/admin/loyalty-wallet-preview")}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <FaEye />
              <span>معاينة محفظة نقاط الولاء</span>
            </button>
          </div>
        </div>

        {/* Points Earning Methods */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            طرق كسب النقاط
          </h2>
          <p className="text-gray-600 mb-4">
            تحكم في طريقة حصول عملائك على النقاط وكيفية الاستفادة منها
          </p>
          {pointsEarningEnabled ? (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pointsEarningEnabled}
                      onChange={handleTogglePointsEarning}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gray-600"></div>
                  </label>
                  <span className="text-gray-700">الشراء من متجر</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-600">
                    لكل {pointsPerAmount} SAR يكسب 1 نقطة
                  </span>
                  <button
                    onClick={() => setShowEditPointsEarning(true)}
                    className="flex items-center gap-2 text-purple-600 hover:text-purple-800 cursor-pointer font-medium"
                  >
                    <FaEdit />
                    <span>تعديل</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pointsEarningEnabled}
                    onChange={handleTogglePointsEarning}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                </label>
                <span className="text-gray-700">الشراء من متجر</span>
              </div>
              <button
                onClick={() => setShowEditPointsEarning(true)}
                className="flex items-center gap-2 text-purple-600 hover:text-purple-800 cursor-pointer font-medium"
              >
                <FaEdit />
                <span>تعديل</span>
              </button>
            </div>
          )}

          {/* Edit Points Earning Modal */}
          {showEditPointsEarning && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-lg relative">
                <button
                  onClick={() => setShowEditPointsEarning(false)}
                  className="absolute top-4 left-4 text-gray-500 hover:text-gray-700 cursor-pointer"
                >
                  <FaTimes size={20} />
                </button>
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">
                  تعديل طريقة كسب النقاط
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-700 mb-3 text-right">
                      عند الشراء من المتجر
                    </label>
                    <div className="flex items-center gap-3 justify-end">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={1}
                          disabled
                          className="px-3 py-2 border border-gray-300 rounded-lg w-20 bg-gray-100"
                        />
                        <span className="text-gray-500 text-sm">نقطة</span>
                      </div>
                      <span className="text-gray-700">يكسب</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={pointsPerAmount}
                          onChange={(e) =>
                            setPointsPerAmount(parseInt(e.target.value) || 1)
                          }
                          className="px-3 py-2 border border-gray-300 rounded-lg w-20"
                          min="1"
                        />
                        <span className="text-gray-500 text-sm">SAR</span>
                      </div>
                      <span className="text-gray-700">لكل</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 p-3 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">i</span>
                    </div>
                    <p className="text-sm text-gray-700 text-right">
                      طريقة الاحتساب تكون على مجموع اسعار المنتجات فقط دون
                      التكاليف الأخرى
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={handleSavePointsEarning}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
                  >
                    حفظ
                  </button>
                  <button
                    onClick={() => setShowEditPointsEarning(false)}
                    className="flex-1 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Points Validity Period */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            فترة صلاحية النقاط
          </h2>
          <div className="flex items-center justify-between">
            <p className="text-gray-600">
              عند كسب العميل النقاط تكون صالحة لمدة {pointsValidityDays} يوم
            </p>
            <button
              onClick={() => setShowEditValidity(true)}
              className="text-blue-600 hover:text-blue-800 cursor-pointer"
            >
              <FaEdit />
            </button>
          </div>

          {showEditValidity && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <label className="text-gray-700">فترة الصلاحية:</label>
                <input
                  type="number"
                  value={pointsValidityDays}
                  onChange={(e) =>
                    setPointsValidityDays(parseInt(e.target.value) || 365)
                  }
                  className="px-3 py-2 border border-gray-300 rounded-lg w-32"
                  min="1"
                />
                <label className="text-gray-700">يوم</label>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSaveValidity}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
                >
                  حفظ
                </button>
                <button
                  onClick={() => setShowEditValidity(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Points Redemption Methods */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            طرق استبدال النقاط
          </h2>
          <p className="text-gray-600 mb-4">يمكنك إضافة 10 طرق بحد أقصى</p>
          <button
            onClick={() => {
              setEditingRedemption(null);
              setRedemptionForm({
                name: "",
                pointsRequired: "",
                discountType: "percent",
                discountValue: "",
                description: "",
              });
              setShowAddRedemption(true);
            }}
            disabled={redemptionMethods.length >= 10}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors mb-4 ${
              redemptionMethods.length >= 10
                ? "bg-gray-400 text-white cursor-not-allowed"
                : "bg-purple-600 text-white hover:bg-purple-700 cursor-pointer"
            }`}
          >
            <FaPlus />
            <span>+ إضافة طريقة استبدال النقاط</span>
          </button>

          {redemptionMethods.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="mb-2">لا توجد أي طريقة لاستبدال النقاط</p>
              <p className="text-sm">
                سوف تتمكن من تفعيل برنامج الولاء بعد إضافة طريقة استبدال النقاط
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {redemptionMethods.map((method) => (
                <div
                  key={method.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div>
                    <h4 className="font-semibold text-gray-800">
                      {method.name}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {method.pointsRequired} نقطة = {method.discountValue}{" "}
                      {method.discountType === "percent" ? "%" : "ريال"} خصم
                    </p>
                    {method.description && (
                      <p className="text-sm text-gray-500 mt-1">
                        {method.description}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditRedemption(method)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => handleDeleteRedemption(method.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add/Edit Redemption Modal */}
          {showAddRedemption && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h3 className="text-xl font-bold text-gray-800 mb-4">
                  {editingRedemption
                    ? "تعديل طريقة الاستبدال"
                    : "إضافة طريقة استبدال"}
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-700 mb-2">
                      اسم الطريقة
                    </label>
                    <input
                      type="text"
                      value={redemptionForm.name}
                      onChange={(e) =>
                        setRedemptionForm({
                          ...redemptionForm,
                          name: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="مثال: خصم 10%"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2">
                      النقاط المطلوبة
                    </label>
                    <input
                      type="number"
                      value={redemptionForm.pointsRequired}
                      onChange={(e) =>
                        setRedemptionForm({
                          ...redemptionForm,
                          pointsRequired: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="100"
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2">
                      نوع الخصم
                    </label>
                    <select
                      value={redemptionForm.discountType}
                      onChange={(e) =>
                        setRedemptionForm({
                          ...redemptionForm,
                          discountType: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="percent">نسبة مئوية (%)</option>
                      <option value="fixed">قيمة ثابتة (ريال)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2">
                      قيمة الخصم
                    </label>
                    <input
                      type="number"
                      value={redemptionForm.discountValue}
                      onChange={(e) =>
                        setRedemptionForm({
                          ...redemptionForm,
                          discountValue: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder={
                        redemptionForm.discountType === "percent" ? "10" : "50"
                      }
                      min="0"
                      step={
                        redemptionForm.discountType === "percent" ? "1" : "0.01"
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2">
                      الوصف (اختياري)
                    </label>
                    <textarea
                      value={redemptionForm.description}
                      onChange={(e) =>
                        setRedemptionForm({
                          ...redemptionForm,
                          description: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      rows="3"
                      placeholder="وصف طريقة الاستبدال..."
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={
                      editingRedemption
                        ? handleEditRedemption
                        : handleAddRedemption
                    }
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
                  >
                    {editingRedemption ? "تحديث" : "إضافة"}
                  </button>
                  <button
                    onClick={() => {
                      setShowAddRedemption(false);
                      setEditingRedemption(null);
                      setRedemptionForm({
                        name: "",
                        pointsRequired: "",
                        discountType: "percent",
                        discountValue: "",
                        description: "",
                      });
                    }}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Add User Modal */}
          {showAddUserModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-md relative">
                <button
                  onClick={() => {
                    setShowAddUserModal(false);
                    setUserForm({ name: "", email: "", phone: "" });
                  }}
                  className="absolute top-4 left-4 text-gray-500 hover:text-gray-700 cursor-pointer"
                >
                  <FaTimes size={20} />
                </button>
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">
                  إضافة عميل جديد
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-700 mb-2 text-right">
                      الاسم الكامل *
                    </label>
                    <input
                      type="text"
                      value={userForm.name}
                      onChange={(e) =>
                        setUserForm({ ...userForm, name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="أدخل الاسم الكامل"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2 text-right">
                      البريد الإلكتروني *
                    </label>
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={(e) =>
                        setUserForm({ ...userForm, email: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="example@email.com"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2 text-right">
                      رقم الهاتف *
                    </label>
                    <input
                      type="tel"
                      value={userForm.phone}
                      onChange={(e) =>
                        setUserForm({ ...userForm, phone: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="05xxxxxxxx"
                    />
                  </div>
                  <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">i</span>
                    </div>
                    <p className="text-sm text-gray-700 text-right">
                      سيتم إنشاء حساب للعميل مع كلمة مرور تلقائية وتفعيل برنامج
                      الولاء له تلقائياً
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={handleAddUser}
                    disabled={addingUser}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors cursor-pointer ${
                      addingUser
                        ? "bg-gray-400 text-white cursor-not-allowed"
                        : "bg-green-600 text-white hover:bg-green-700"
                    }`}
                  >
                    {addingUser ? "جاري الإضافة..." : "إضافة العميل"}
                  </button>
                  <button
                    onClick={() => {
                      setShowAddUserModal(false);
                      setUserForm({ name: "", email: "", phone: "" });
                    }}
                    disabled={addingUser}
                    className="flex-1 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminLoyaltyProgram;
