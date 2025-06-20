import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";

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
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg flex flex-col min-h-screen">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold text-[#0c8a4d]">لوحة التحكم</h2>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <a
            href="/admin/dashboard"
            className="block py-2 px-4 rounded hover:bg-gray-100 font-semibold text-[#0c8a4d]"
          >
            الرئيسية
          </a>
          <a
            href="/admin/products"
            className="block py-2 px-4 rounded hover:bg-gray-100"
          >
            المنتجات
          </a>
          <a href="#" className="block py-2 px-4 rounded hover:bg-gray-100">
            الطلبات
          </a>
          <a href="#" className="block py-2 px-4 rounded hover:bg-gray-100">
            العملاء
          </a>
          <a href="#" className="block py-2 px-4 rounded hover:bg-gray-100">
            الإعدادات
          </a>
        </nav>
        <div className="p-4 border-t">
          <button className="w-full bg-red-500 text-white py-2 rounded hover:bg-red-600 transition">
            تسجيل الخروج
          </button>
        </div>
      </aside>
      {/* Main Content */}
      <main className="flex-1 p-8">
        <h1 className="text-3xl font-bold mb-8 text-[#0c8a4d]">
          مرحباً بك في لوحة التحكم
        </h1>
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="bg-white rounded-lg shadow p-6 flex items-center gap-4"
            >
              <span className="text-3xl">{stat.icon}</span>
              <div>
                <div className="text-2xl font-bold text-[#0c8a4d]">
                  {stat.value}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
        {/* Quick Actions */}
        <div className="mb-10">
          <h2 className="text-xl font-semibold mb-4">إجراءات سريعة</h2>
          <div className="flex flex-wrap gap-4">
            <a
              href="/admin/products"
              className="bg-[#0c8a4d] text-white px-6 py-3 rounded-md hover:bg-green-800 transition-colors"
            >
              إضافة منتج جديد
            </a>
            <a
              href="#"
              className="bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
            >
              عرض الطلبات
            </a>
          </div>
        </div>
        {/* Recent Activity */}
        <div>
          <h2 className="text-xl font-semibold mb-4">آخر الأنشطة</h2>
          <div className="bg-white rounded-lg shadow p-6 text-gray-500">
            لا توجد أنشطة حديثة بعد.
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
