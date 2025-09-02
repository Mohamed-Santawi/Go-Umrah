import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";
import ChangePasswordModal from "../components/ChangePasswordModal";
import { FaKey } from "react-icons/fa";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const stats = [
  { label: "إجمالي المنتجات", value: 0, icon: "📦" },
  { label: "إجمالي الطلبات", value: 0, icon: "🧾" },
  { label: "العملاء", value: 0, icon: "👤" },
  { label: "المبيعات", value: "0 ريال", icon: "💰" },
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [exchangeRate, setExchangeRate] = useState("13.5");
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Load exchange rate when component mounts and set up real-time listener
  useEffect(() => {
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Set up real-time listener for exchange rate changes
    const unsubscribe = onSnapshot(settingsRef, (doc) => {
      if (doc.exists()) {
        setExchangeRate(doc.data().value || "13.5");
      }
    });

    return () => unsubscribe();
  }, []);

  const handleExchangeRateChange = async (e) => {
    const newRate = e.target.value;
    setExchangeRate(newRate);

    try {
      await setDoc(doc(db, "settings", "exchangeRate"), {
        value: newRate,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error("Error updating exchange rate:", error);
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
          مرحباً بك في لوحة التحكم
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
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
        <div className="flex items-center gap-4">
          <label className="text-gray-700 font-medium">سعر صرف الدولار:</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={exchangeRate}
            onChange={handleExchangeRateChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent w-24"
          />
          <span className="text-gray-600">ريال سعودي</span>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          هذا السعر سيتم استخدامه لحساب الأسعار بالريال السعودي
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
          لا توجد أنشطة حديثة بعد.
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
