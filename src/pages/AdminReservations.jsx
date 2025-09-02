import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import AdminLayout from "../components/AdminLayout";
import {
  FaEye,
  FaCheck,
  FaTimes,
  FaClock,
  FaCalendarAlt,
  FaUser,
  FaMapMarkerAlt,
  FaLandmark,
  FaBus,
} from "react-icons/fa";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminReservations = () => {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState([]);
  const [tourBookings, setTourBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [activeTab, setActiveTab] = useState("attractions"); // "attractions" or "tours"

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    fetchReservations();
    fetchTourBookings();
  }, []);

  const fetchReservations = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "reservations"));
      const reservationsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        type: "attraction",
      }));
      setReservations(reservationsData);
    } catch (error) {
      console.error("Error fetching reservations:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTourBookings = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "tourBookings"));
      const tourBookingsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        type: "tour",
      }));
      setTourBookings(tourBookingsData);
    } catch (error) {
      console.error("Error fetching tour bookings:", error);
    }
  };

  const updateReservationStatus = async (id, status, type) => {
    try {
      const collectionName = type === "tour" ? "tourBookings" : "reservations";
      await updateDoc(doc(db, collectionName, id), { status });
      if (type === "tour") {
        fetchTourBookings();
      } else {
        fetchReservations();
      }
    } catch (error) {
      console.error("Error updating reservation:", error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "confirmed":
        return "bg-green-100 text-[hsl(173,100%,25%)]";
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "completed":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "pending":
        return "في الانتظار";
      case "confirmed":
        return "مؤكد";
      case "cancelled":
        return "ملغي";
      case "completed":
        return "مكتمل";
      default:
        return status;
    }
  };

  const getAllReservations = () => {
    const all = [...reservations, ...tourBookings];
    return all.filter((reservation) => {
      if (filter === "all") return true;
      return reservation.status === filter;
    });
  };

  const getFilteredReservations = () => {
    const data = activeTab === "attractions" ? reservations : tourBookings;
    return data.filter((reservation) => {
      if (filter === "all") return true;
      return reservation.status === filter;
    });
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
          حجوزات المزارات والجولات
        </h1>
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
          >
            <option value="all">جميع الحجوزات</option>
            <option value="pending">في الانتظار</option>
            <option value="confirmed">مؤكد</option>
            <option value="cancelled">ملغي</option>
            <option value="completed">مكتمل</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab("attractions")}
          className={`px-4 py-2 font-medium ${
            activeTab === "attractions"
              ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          حجوزات المزارات ({reservations.length})
        </button>
        <button
          onClick={() => setActiveTab("tours")}
          className={`px-4 py-2 font-medium ${
            activeTab === "tours"
              ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          حجوزات الجولات ({tourBookings.length})
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)] mx-auto"></div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    العميل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    نوع الحجز
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    التاريخ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المبلغ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الحالة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {getFilteredReservations().map((reservation) => (
                  <tr key={reservation.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-[hsl(173,100%,25%)] flex items-center justify-center text-white">
                            <FaUser />
                          </div>
                        </div>
                        <div className="mr-4">
                          <div className="text-sm font-medium text-gray-900">
                            {reservation.customerName || "غير محدد"}
                          </div>
                          <div className="text-sm text-gray-500">
                            {reservation.customerEmail || "غير محدد"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {activeTab === "attractions" ? (
                          <>
                            <div className="flex items-center gap-2">
                              <FaLandmark className="text-[hsl(173,100%,25%)]" />
                              حجز مزار
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <FaBus className="text-[hsl(173,100%,25%)]" />
                              حجز جولة
                            </div>
                          </>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">
                        {reservation.itemName || reservation.tourTitle}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {reservation.checkIn && (
                          <div className="flex items-center gap-1">
                            <FaCalendarAlt className="text-[hsl(173,100%,25%)]" />
                            {new Date(reservation.checkIn).toLocaleDateString(
                              "ar-SA"
                            )}
                          </div>
                        )}
                        {reservation.checkOut && (
                          <div className="text-xs text-gray-500">
                            إلى{" "}
                            {new Date(reservation.checkOut).toLocaleDateString(
                              "ar-SA"
                            )}
                          </div>
                        )}
                        {reservation.tourDate && (
                          <div className="flex items-center gap-1">
                            <FaCalendarAlt className="text-[hsl(173,100%,25%)]" />
                            {new Date(reservation.tourDate).toLocaleDateString(
                              "ar-SA"
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {reservation.totalAmount || reservation.tourPrice} ريال
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                          reservation.status
                        )}`}
                      >
                        {getStatusText(reservation.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedReservation(reservation)}
                          className="text-[hsl(173,100%,25%)] hover:text-green-700"
                        >
                          <FaEye />
                        </button>
                        {reservation.status === "pending" && (
                          <>
                            <button
                              onClick={() =>
                                updateReservationStatus(
                                  reservation.id,
                                  "confirmed",
                                  activeTab === "tours" ? "tour" : "attraction"
                                )
                              }
                              className="text-green-600 hover:text-green-700"
                            >
                              <FaCheck />
                            </button>
                            <button
                              onClick={() =>
                                updateReservationStatus(
                                  reservation.id,
                                  "cancelled",
                                  activeTab === "tours" ? "tour" : "attraction"
                                )
                              }
                              className="text-red-600 hover:text-red-700"
                            >
                              <FaTimes />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {getFilteredReservations().length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          لا توجد حجوزات{" "}
          {filter !== "all" && `بالحالة "${getStatusText(filter)}"`}{" "}
          {activeTab === "attractions" ? "للمزارات" : "للجولات"}
        </div>
      )}

      {/* Reservation Details Modal */}
      {selectedReservation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">تفاصيل الحجز</h2>
              <button
                onClick={() => setSelectedReservation(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    اسم العميل
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedReservation.customerName}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    البريد الإلكتروني
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedReservation.customerEmail}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    رقم الهاتف
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedReservation.customerPhone || "غير محدد"}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    نوع الحجز
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedReservation.type === "tour"
                      ? "حجز جولة سياحية"
                      : "حجز مزار"}
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  اسم العنصر المحجوز
                </label>
                <p className="text-sm text-gray-900">
                  {selectedReservation.itemName ||
                    selectedReservation.tourTitle}
                </p>
              </div>
              {(selectedReservation.checkIn ||
                selectedReservation.tourDate) && (
                <div className="grid grid-cols-2 gap-4">
                  {selectedReservation.checkIn && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        تاريخ الوصول
                      </label>
                      <p className="text-sm text-gray-900">
                        {new Date(
                          selectedReservation.checkIn
                        ).toLocaleDateString("ar-SA")}
                      </p>
                    </div>
                  )}
                  {selectedReservation.checkOut && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        تاريخ المغادرة
                      </label>
                      <p className="text-sm text-gray-900">
                        {new Date(
                          selectedReservation.checkOut
                        ).toLocaleDateString("ar-SA")}
                      </p>
                    </div>
                  )}
                  {selectedReservation.tourDate && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        تاريخ الجولة
                      </label>
                      <p className="text-sm text-gray-900">
                        {new Date(
                          selectedReservation.tourDate
                        ).toLocaleDateString("ar-SA")}
                      </p>
                    </div>
                  )}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  المبلغ الإجمالي
                </label>
                <p className="text-lg font-semibold text-[hsl(173,100%,25%)]">
                  {selectedReservation.totalAmount ||
                    selectedReservation.tourPrice}{" "}
                  ريال
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  الحالة
                </label>
                <span
                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                    selectedReservation.status
                  )}`}
                >
                  {getStatusText(selectedReservation.status)}
                </span>
              </div>
              {selectedReservation.notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    ملاحظات
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedReservation.notes}
                  </p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  تاريخ الحجز
                </label>
                <p className="text-sm text-gray-900">
                  {selectedReservation.createdAt
                    ?.toDate?.()
                    ?.toLocaleDateString("ar-SA") || "غير محدد"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReservations;
