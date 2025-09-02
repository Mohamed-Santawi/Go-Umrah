import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { getTripOrders } from "../services/tripOrdersApi";

const AdminStoreOrders = () => {
  const [orders, setOrders] = useState([]);
  const [tripOrders, setTripOrders] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem("storeOrders");
    if (stored) {
      setOrders(JSON.parse(stored));
    }
    // Fetch trip orders from Firestore
    getTripOrders().then(setTripOrders);
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold mb-8 text-[hsl(173,100%,25%)]">الطلبات</h1>
      {/* Trip Product Orders Section */}
      <h2 className="text-2xl font-bold mb-4 text-[hsl(173,100%,25%)]">
        طلبات منتجات الرحلات
      </h2>
      {tripOrders.length === 0 ? (
        <p className="text-center text-gray-500 mb-8">لا توجد طلبات بعد.</p>
      ) : (
        <div className="overflow-x-auto mb-10">
          <table className="min-w-full bg-white rounded-lg shadow-md">
            <thead>
              <tr>
                <th className="px-4 py-2">اسم المعتمر</th>
                <th className="px-4 py-2">اسم الباقة</th>
                <th className="px-4 py-2">نوع الحجز</th>
                <th className="px-4 py-2">هل يرافقك أطفال؟</th>
                <th className="px-4 py-2">السعر النهائي</th>
                <th className="px-4 py-2">التاريخ</th>
                <th className="px-4 py-2">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {tripOrders.map((order) => (
                <tr key={order.id}>
                  <td className="border px-4 py-2">
                    {order.values?.["اسم المعتمر"] || order.name}
                  </td>
                  <td className="border px-4 py-2">{order.productName}</td>
                  <td className="border px-4 py-2">
                    {order.values
                      ? order.fields?.find((f) => f.label.includes("نوع الحجز"))
                        ? order.values[
                            order.fields.find((f) =>
                              f.label.includes("نوع الحجز")
                            ).label
                          ]
                        : ""
                      : order.roomType &&
                        {
                          quad: "غرفة رباعية",
                          triple: "غرفة ثلاثية",
                          double: "غرفة ثنائية",
                          single: "غرفة فردية",
                        }[order.roomType]}
                  </td>
                  <td className="border px-4 py-2">
                    {order.values
                      ? order.fields?.find((f) => f.label.includes("أطفال"))
                        ? order.values[
                            order.fields.find((f) => f.label.includes("أطفال"))
                              .label
                          ]
                        : ""
                      : order.childOption &&
                        {
                          none: "لا يرافقني طفل",
                          infant: "نعم معي رضيع أقل من سنتين",
                          child:
                            "نعم معي طفل أكبر من سنتين لا يحتاج سرير أو مقعد باص",
                        }[order.childOption]}
                  </td>
                  <td className="border px-4 py-2">{order.finalPrice} ر.س</td>
                  <td className="border px-4 py-2">
                    {order.createdAt ? order.createdAt.split("T")[0] : ""}
                  </td>
                  <td className="border px-4 py-2">
                    {order.status || "pending"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Store Orders Section */}
      <h2 className="text-2xl font-bold mb-4 text-[hsl(173,100%,25%)]">طلبات المتجر</h2>
      {orders.length === 0 ? (
        <p className="text-center text-gray-500">لا توجد طلبات بعد.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white rounded-lg shadow-md">
            <thead>
              <tr>
                <th className="px-4 py-2">رقم الطلب</th>
                <th className="px-4 py-2">المستخدم</th>
                <th className="px-4 py-2">المنتجات</th>
                <th className="px-4 py-2">الإجمالي</th>
                <th className="px-4 py-2">التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="border px-4 py-2">{order.id}</td>
                  <td className="border px-4 py-2">{order.user}</td>
                  <td className="border px-4 py-2">
                    {order.items.map((item) => item.title).join(", ")}
                  </td>
                  <td className="border px-4 py-2">{order.total} ريال</td>
                  <td className="border px-4 py-2">{order.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminStoreOrders;
