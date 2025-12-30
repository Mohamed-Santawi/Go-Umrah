import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import {
  doc,
  setDoc,
  onSnapshot,
  collection,
  query,
  orderBy,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";
import ChangePasswordModal from "../components/ChangePasswordModal";
import { FaKey } from "react-icons/fa";
import { hasAdminAccess } from "../utils/adminAuth";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [exchangeRate, setExchangeRate] = useState("20");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [advertisingRequestsCount, setAdvertisingRequestsCount] = useState(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [isUpdatingRate, setIsUpdatingRate] = useState(false);

  // Real analytics data
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalSales, setTotalSales] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Load exchange rate when component mounts and set up real-time listener
  useEffect(() => {
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Set up real-time listener for exchange rate changes
    const unsubscribe = onSnapshot(
      settingsRef,
      (doc) => {
        if (doc.exists()) {
          setExchangeRate(doc.data().rate || "20");
        }
      },
      (error) => {
        // Handle errors gracefully
        console.error("Error loading exchange rate:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  // Load advertising requests count (only for admin)
  useEffect(() => {
    const currentUser = auth.currentUser;

    // Only load advertising requests if user is main admin
    if (!currentUser || currentUser.email !== ADMIN_EMAIL) {
      // Team members don't have permission to read advertising requests
      setAdvertisingRequestsCount(0);
      setPendingRequestsCount(0);
      return;
    }

    const q = query(
      collection(db, "advertisingRequests"),
      orderBy("submittedAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const totalCount = snapshot.docs.length;
        const pendingCount = snapshot.docs.filter(
          (doc) => doc.data().status === "pending"
        ).length;

        setAdvertisingRequestsCount(totalCount);
        setPendingRequestsCount(pendingCount);
      },
      (error) => {
        // Handle errors gracefully - these are usually temporary connection issues
        // Only log if user is admin, otherwise it's expected
        if (currentUser && currentUser.email === ADMIN_EMAIL) {
          console.error("Error loading advertising requests:", error);
        }
        // Don't show error to user, just log it
      }
    );

    return () => unsubscribe();
  }, []);

  // Load real analytics data
  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        // Load total products
        const productsSnapshot = await getDocs(collection(db, "products"));
        setTotalProducts(productsSnapshot.docs.length);

        // Load total orders (from bookings collection)
        const bookingsSnapshot = await getDocs(collection(db, "bookings"));
        setTotalOrders(bookingsSnapshot.docs.length);

        // Calculate total sales from bookings
        let salesTotal = 0;
        bookingsSnapshot.docs.forEach((doc) => {
          const data = doc.data();
          if (data.totalPrice) {
            salesTotal += parseFloat(data.totalPrice) || 0;
          }
        });
        setTotalSales(salesTotal);

        // Load total customers from users collection (excluding admin)
        try {
          const usersSnapshot = await getDocs(collection(db, "users"));

          // Debug: Log all users to see duplicates
          usersSnapshot.docs.forEach((doc, index) => {
            const userData = doc.data();

          });

          // Filter out admin user and get unique emails
          const uniqueEmails = new Set();
          const regularUsers = usersSnapshot.docs.filter((doc) => {
            const userData = doc.data();
            if (userData.email !== ADMIN_EMAIL) {
              uniqueEmails.add(userData.email);
              return true;
            }
            return false;
          });

          // Use unique emails count instead of total documents
          setTotalCustomers(uniqueEmails.size);
        } catch {

          // Fallback: count unique users from bookings (excluding admin)
          const uniqueCustomers = new Set();
          bookingsSnapshot.docs.forEach((doc) => {
            const data = doc.data();
            if (data.userEmail && data.userEmail !== ADMIN_EMAIL) {
              uniqueCustomers.add(data.userEmail);
            }
          });
          setTotalCustomers(uniqueCustomers.size);
        }
      } catch (error) {

      }
    };

    loadAnalytics();
  }, []);

  const handleExchangeRateInputChange = (e) => {
    setExchangeRate(e.target.value);
  };

  const handleConfirmExchangeRate = async () => {
    setIsUpdatingRate(true);
    try {
      await setDoc(doc(db, "settings", "exchangeRate"), {
        rate: exchangeRate,
        updatedAt: new Date().toISOString(),
      });
      alert("تم تأكيد سعر التحويل بنجاح!");
    } catch (error) {

      alert("حدث خطأ في تحديث سعر التحويل");
    } finally {
      setIsUpdatingRate(false);
    }
  };

  const stats = [
    { label: "إجمالي المنتجات", value: totalProducts, icon: "" },
    { label: "إجمالي الطلبات", value: totalOrders, icon: "" },
    { label: "العملاء", value: totalCustomers, icon: "" },
    {
      label: "المبيعات",
      value: `${totalSales.toLocaleString()} ريال`,
      icon: "",
    },
    { label: "طلبات الإعلان", value: advertisingRequestsCount, icon: "" },
    { label: "طلبات في الانتظار", value: pendingRequestsCount, icon: "" },
  ];

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
          مرحبا بك في لوحة التحكم
        </h1>
        {/* <button
          onClick={() => setShowPasswordModal(true)}
          className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded-md hover:bg-[hsl(173,100%,35%)] transition-colors flex items-center gap-2"
        >
          <FaKey />
          تغيير كلمة المرور
        </button> */}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-10">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white rounded-lg shadow p-4 flex items-center gap-4 sm:p-6"
          >
            <span className="text-2xl sm:text-3xl">{stat.icon}</span>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[hsl(173,100%,25%)]">
                {stat.value}
              </div>
              <div className="text-gray-600 text-sm sm:text-base">
                {stat.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Exchange Rate Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-10">
        <h2 className="text-xl font-semibold mb-4">إعدادات سعر الصرف</h2>
        <div className="flex items-center gap-4 mb-4">
          <label className="text-gray-700 font-medium">
            سعر صرف الريال السعودي:
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={exchangeRate}
            onChange={handleExchangeRateInputChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent w-24"
          />
          <span className="text-gray-600">جنيه مصري</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleConfirmExchangeRate}
            disabled={isUpdatingRate}
            className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-6 py-2 rounded-md hover:bg-[hsl(173,100%,35%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isUpdatingRate ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                جاري التحديث...
              </>
            ) : (
              "تأكيد سعر التحويل"
            )}
          </button>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          هذا السعر سيتم استخدامه لحساب الأسعار بالجنيه المصري في صفحة الدفع
        </p>
      </div>

      {/* Quick Actions */}
      <div className="mb-10">
        <h2 className="text-xl font-semibold mb-4">إجراءات سريعة</h2>
        <div className="flex flex-wrap gap-4">
          <Link
            to="/admin/products/create"
            className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors"
          >
            إضافة منتج جديد
          </Link>
          <Link
            to="/admin/attractions"
            className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors"
          >
            إدارة المزارات
          </Link>
          <Link
            to="/admin/store-dashboard"
            className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors"
          >
            إدارة متجر المنتجات
          </Link>
          <Link
            to="/admin/advertising-requests"
            className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors"
          >
            طلبات الإعلان ({pendingRequestsCount})
          </Link>
          <Link
            to="/admin/store-orders"
            className="cursor-pointer bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
          >
            طلبات المتجر
          </Link>
          <Link
            to="/admin/reservations"
            className="cursor-pointer bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
          >
            إدارة الحجوزات
          </Link>
          <Link
            to="/admin/discount-codes"
            className="cursor-pointer bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
          >
            إدارة أكواد الخصم
          </Link>
          <Link
            to="/admin/field-values"
            className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors"
          >
            قيم حقول المدير
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-xl font-semibold mb-4">آخر الأنشطة</h2>
        <div className="bg-white rounded-lg shadow p-6 text-gray-500">
          {advertisingRequestsCount > 0 ? (
            <div>
              <p>لديك {advertisingRequestsCount} طلب إعلان جديد</p>
              {pendingRequestsCount > 0 && (
                <p className="text-yellow-600 font-medium mt-2">
                  {pendingRequestsCount} طلب في انتظار المراجعة
                </p>
              )}
              <Link
                to="/admin/advertising-requests"
                className="inline-block mt-3 text-[hsl(173,100%,25%)] hover:underline"
              >
                عرض جميع الطلبات
              </Link>
            </div>
          ) : (
            "لا توجد أنشطة حديثة بعد."
          )}
        </div>
      </div>

      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </AdminLayout>
  );
};

export default AdminDashboard;
