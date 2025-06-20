import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const dummyOrders = [
  {
    id: "ORD-1001",
    customer: "أحمد محمد",
    status: "جديد",
    total: 3500,
    date: "2024-06-01",
    items: [{ name: "باقة عمرة ذهبية", qty: 1, price: 3500 }],
    address: "الرياض، السعودية",
    phone: "0500000000",
  },
  {
    id: "ORD-1002",
    customer: "فاطمة علي",
    status: "مكتمل",
    total: 2500,
    date: "2024-05-28",
    items: [{ name: "باقة عمرة فضية", qty: 1, price: 2500 }],
    address: "جدة، السعودية",
    phone: "0555555555",
  },
];

const statusColors = {
  جديد: "bg-blue-100 text-blue-700",
  "قيد التنفيذ": "bg-yellow-100 text-yellow-700",
  مكتمل: "bg-green-100 text-green-700",
  ملغي: "bg-red-100 text-red-700",
};

const AdminOrders = () => {
  const [orders, setOrders] = useState(dummyOrders);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Filtered orders
  const filteredOrders = orders.filter(
    (order) =>
      order.id.includes(search) ||
      order.customer.includes(search) ||
      order.status.includes(search)
  );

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
            className="block py-2 px-4 rounded hover:bg-gray-100"
          >
            الرئيسية
          </a>
          <a
            href="/admin/products"
            className="block py-2 px-4 rounded hover:bg-gray-100"
          >
            المنتجات
          </a>
          <a
            href="/admin/orders"
            className="block py-2 px-4 rounded hover:bg-gray-100 font-semibold text-[#0c8a4d]"
          >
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
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-[#0c8a4d]">الطلبات</h1>
          <input
            type="text"
            placeholder="بحث برقم الطلب أو العميل أو الحالة..."
            className="p-2 border rounded w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-right">
            <thead>
              <tr className="bg-gray-100">
                <th className="py-3 px-4 font-semibold">رقم الطلب</th>
                <th className="py-3 px-4 font-semibold">العميل</th>
                <th className="py-3 px-4 font-semibold">الحالة</th>
                <th className="py-3 px-4 font-semibold">الإجمالي</th>
                <th className="py-3 px-4 font-semibold">التاريخ</th>
                <th className="py-3 px-4 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-gray-500">
                    لا توجد طلبات مطابقة.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b">
                    <td className="py-3 px-4">{order.id}</td>
                    <td className="py-3 px-4">{order.customer}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          statusColors[order.status] ||
                          "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">{order.total} ريال</td>
                    <td className="py-3 px-4">{order.date}</td>
                    <td className="py-3 px-4">
                      <button
                        className="text-blue-600 hover:underline"
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowModal(true);
                        }}
                      >
                        تفاصيل
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Order Details Modal */}
        {showModal && selectedOrder && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-lg relative">
              <button
                className="absolute top-2 left-2 text-gray-500 hover:text-gray-700 text-2xl"
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
              <h2 className="text-xl font-bold mb-4 text-[#0c8a4d]">
                تفاصيل الطلب
              </h2>
              <div className="mb-2">
                <span className="font-semibold">رقم الطلب:</span>{" "}
                {selectedOrder.id}
              </div>
              <div className="mb-2">
                <span className="font-semibold">العميل:</span>{" "}
                {selectedOrder.customer}
              </div>
              <div className="mb-2">
                <span className="font-semibold">الحالة:</span>{" "}
                {selectedOrder.status}
              </div>
              <div className="mb-2">
                <span className="font-semibold">الإجمالي:</span>{" "}
                {selectedOrder.total} ريال
              </div>
              <div className="mb-2">
                <span className="font-semibold">التاريخ:</span>{" "}
                {selectedOrder.date}
              </div>
              <div className="mb-2">
                <span className="font-semibold">العنوان:</span>{" "}
                {selectedOrder.address}
              </div>
              <div className="mb-2">
                <span className="font-semibold">رقم الجوال:</span>{" "}
                {selectedOrder.phone}
              </div>
              <div className="mb-4">
                <span className="font-semibold">المنتجات:</span>
                <ul className="list-disc pr-6 mt-2">
                  {selectedOrder.items.map((item, idx) => (
                    <li key={idx}>
                      {item.name} × {item.qty} ({item.price} ريال)
                    </li>
                  ))}
                </ul>
              </div>
              <button
                className="bg-gray-200 px-6 py-2 rounded"
                onClick={() => setShowModal(false)}
              >
                إغلاق
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminOrders;
