import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../firebase/config";

const FIELD_LABELS = [
  { key: "name", label: "الاسم" },
  { key: "email", label: "البريد الإلكتروني" },
  { key: "phone", label: "رقم الهاتف" },
  { key: "serviceType", label: "نوع الخدمة" },
  { key: "vehicleType", label: "نوع المركبة" },
  { key: "passengers", label: "عدد الركاب" },
  { key: "pickupDate", label: "تاريخ الرحلة" },
  { key: "pickupTime", label: "وقت الرحلة" },
  { key: "from", label: "من" },
  { key: "to", label: "إلى" },
  { key: "pickupLocation", label: "مكان الانطلاق" },
  { key: "dropoffLocation", label: "مكان الوصول" },
  { key: "notes", label: "ملاحظات" },
  { key: "createdAt", label: "تاريخ الطلب" },
];

const AdminTransportationBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      const q = query(
        collection(db, "transportationBookings"),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(q);
      setBookings(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    };
    fetchBookings();
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">جميع حجوزات النقل</h1>
      {loading ? (
        <div>جاري التحميل...</div>
      ) : bookings.length === 0 ? (
        <div>لا توجد حجوزات بعد.</div>
      ) : (
        <div className="grid gap-6">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-lg shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-2 w-full">
                {FIELD_LABELS.map(({ key, label }) => (
                  <div key={key} className="flex flex-col mb-1">
                    <span className="text-xs text-gray-500 font-semibold mb-1">
                      {label}
                    </span>
                    <span className="text-sm text-gray-800 break-words">
                      {key === "createdAt"
                        ? b.createdAt && b.createdAt.toDate
                          ? b.createdAt.toDate().toLocaleString()
                          : "-"
                        : b[key] || "-"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminTransportationBookings;
