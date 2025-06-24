import React, { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const stats = [
  { label: "إجمالي المنتجات", value: 0, icon: "📦" },
  { label: "إجمالي الطلبات", value: 0, icon: "🧾" },
  { label: "العملاء", value: 0, icon: "👤" },
  { label: "المبيعات", value: "0 ريال", icon: "💰" },
];

const AdminDashboard = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold mb-8 text-[#0c8a4d]">
        مرحباً بك في لوحة التحكم
      </h1>
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white rounded-lg shadow p-4 flex items-center gap-4 sm:p-6"
          >
            <span className="text-2xl sm:text-3xl">{stat.icon}</span>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#0c8a4d]">
                {stat.value}
              </div>
              <div className="text-gray-600 text-sm sm:text-base">
                {stat.label}
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Quick Actions */}
      <div className="mb-10">
        <h2 className="text-xl font-semibold mb-4">إجراءات سريعة</h2>
        <div className="flex flex-wrap gap-4">
          <Link
            to="/admin/products/create"
            className="cursor-pointer bg-[#0c8a4d] text-white px-6 py-3 rounded-md hover:bg-green-800 transition-colors"
          >
            إضافة منتج جديد
          </Link>
          <Link
            to="/admin/orders"
            className="cursor-pointer bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
          >
            عرض الطلبات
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
    </AdminLayout>
  );
};

export default AdminDashboard;
