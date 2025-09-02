import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import {
  FaEye,
  FaCheck,
  FaTimes,
  FaBuilding,
  FaEnvelope,
  FaPhone,
  FaTag,
  FaImage,
  FaTrash,
} from "react-icons/fa";
import {
  collection,
  query,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase/config";

const AdminAdvertisements = () => {
  const [advertisements, setAdvertisements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAd, setSelectedAd] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [customFields, setCustomFields] = useState({});

  const categories = [
    { value: "umrah", label: "العمرة" },
    { value: "hajj", label: "الحج" },
    { value: "flights", label: "الطيران" },
    { value: "hotels", label: "الفنادق" },
    { value: "visas", label: "التأشيرات" },
    { value: "transportation", label: "النقل" },
    { value: "attractions", label: "السياحة" },
    { value: "store", label: "المتجر" },
  ];

  useEffect(() => {
    loadAdvertisements();
    loadCustomFields();
  }, []);

  const loadAdvertisements = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, "advertisements"),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const ads = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setAdvertisements(ads);
    } catch (error) {
      console.error("Error loading advertisements:", error);
      // If there's an error, set empty array and show message
      setAdvertisements([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomFields = async () => {
    try {
      const q = query(
        collection(db, "advertisementFormFields"),
        orderBy("order", "asc")
      );
      const querySnapshot = await getDocs(q);
      const fields = {};
      querySnapshot.docs.forEach((doc) => {
        fields[doc.id] = doc.data();
      });
      setCustomFields(fields);
    } catch (error) {
      console.error("Error loading custom fields:", error);
    }
  };

  const handleStatusUpdate = async (adId, newStatus) => {
    try {
      const adRef = doc(db, "advertisements", adId);
      await updateDoc(adRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
        adminReviewedAt: serverTimestamp(),
      });

      // Update local state
      setAdvertisements((prev) =>
        prev.map((ad) =>
          ad.id === adId
            ? { ...ad, status: newStatus, updatedAt: new Date() }
            : ad
        )
      );

      const statusText = newStatus === "approved" ? "موافقة" : "رفض";
      alert(`تم ${statusText} الإعلان بنجاح`);
    } catch (error) {
      console.error("Error updating advertisement status:", error);
      alert("حدث خطأ أثناء تحديث حالة الإعلان");
    }
  };

  const handleDelete = async (adId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الإعلان؟")) {
      try {
        await deleteDoc(doc(db, "advertisements", adId));
        setAdvertisements((prev) => prev.filter((ad) => ad.id !== adId));
        alert("تم حذف الإعلان بنجاح");
      } catch (error) {
        console.error("Error deleting advertisement:", error);
        alert("حدث خطأ أثناء حذف الإعلان");
      }
    }
  };

  const handleAdClick = (ad) => {
    setSelectedAd(ad);
    setShowModal(true);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "-";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-GB"); // Use Gregorian calendar
  };

  const getCategoryLabel = (categoryValue) => {
    const category = categories.find((cat) => cat.value === categoryValue);
    return category ? category.label : categoryValue;
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { label: "في الانتظار", color: "bg-yellow-100 text-yellow-800" },
      approved: { label: "معتمد", color: "bg-green-100 text-green-800" },
      rejected: { label: "مرفوض", color: "bg-red-100 text-red-800" },
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
        {config.label}
      </span>
    );
  };

  const filteredAds = advertisements.filter((ad) => {
    if (filterStatus === "all") return true;
    return ad.status === filterStatus;
  });

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              إدارة الإعلانات
            </h1>
            <p className="text-gray-600 mt-2">
              مراجعة وإدارة إعلانات المستخدمين
            </p>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
          >
            <option value="all">جميع الإعلانات</option>
            <option value="pending">في الانتظار</option>
            <option value="approved">معتمد</option>
            <option value="rejected">مرفوض</option>
          </select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الإعلانات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {advertisements.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">في الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {advertisements.filter((ad) => ad.status === "pending").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">معتمد</h3>
            <p className="text-2xl font-bold text-green-600">
              {advertisements.filter((ad) => ad.status === "approved").length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">مرفوض</h3>
            <p className="text-2xl font-bold text-red-600">
              {advertisements.filter((ad) => ad.status === "rejected").length}
            </p>
          </div>
        </div>

        {/* Advertisements Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الشركة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    معلومات الاتصال
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    القسم
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الصور
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الحالة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    التاريخ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAds.map((ad) => (
                  <tr key={ad.id} className="hover:bg-gray-50">
                    {/* Company Info */}
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {ad.companyName}
                      </div>
                      <div className="text-sm text-gray-500">{ad.userName}</div>
                    </td>

                    {/* Contact Info */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <FaEnvelope className="text-[hsl(173,100%,25%)]" />
                          <span>{ad.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FaPhone className="text-[hsl(173,100%,25%)]" />
                          <span>{ad.phone}</span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <FaTag className="text-[hsl(173,100%,25%)]" />
                        <span>{getCategoryLabel(ad.category)}</span>
                      </div>
                    </td>

                    {/* Images */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        {ad.images && ad.images.length > 0 ? (
                          <div className="flex -space-x-2">
                            {ad.images.slice(0, 3).map((image, index) => (
                              <img
                                key={index}
                                src={image.url}
                                alt={`${ad.companyName} - ${index + 1}`}
                                className="h-8 w-8 rounded-full object-cover border-2 border-white"
                                title={image.name}
                              />
                            ))}
                            {ad.images.length > 3 && (
                              <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-600 border-2 border-white">
                                +{ad.images.length - 3}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <FaImage className="text-gray-400" />
                            <span>لا توجد صور</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 text-sm">
                      {getStatusBadge(ad.status)}
                    </td>

                    {/* Date */}
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDate(ad.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <button
                          onClick={() => handleAdClick(ad)}
                          className="text-blue-600 cursor-pointer hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                          title="عرض التفاصيل"
                        >
                          <FaEye />
                        </button>
                        {ad.status === "pending" && (
                          <>
                            <button
                              onClick={() =>
                                handleStatusUpdate(ad.id, "approved")
                              }
                              className="text-green-600 cursor-pointer hover:text-green-900 bg-green-50 hover:bg-green-100 p-2 rounded-lg transition-colors"
                              title="موافقة"
                            >
                              <FaCheck />
                            </button>
                            <button
                              onClick={() =>
                                handleStatusUpdate(ad.id, "rejected")
                              }
                              className="text-red-600 cursor-pointer hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                              title="رفض"
                            >
                              <FaTimes />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(ad.id)}
                          className="text-red-600 cursor-pointer hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                          title="حذف الإعلان"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredAds.length === 0 && (
            <div className="text-center py-12">
              <FaBuilding className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                لا توجد إعلانات
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {filterStatus === "all"
                  ? "لم يتم العثور على أي إعلانات"
                  : `لا توجد إعلانات بحالة "${filterStatus}"`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Advertisement Detail Modal */}
      {showModal && selectedAd && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-5xl w-full max-h-[95vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold text-gray-800">
                  {selectedAd.companyName}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 cursor-pointer hover:text-gray-600"
                >
                  <FaTimes size={20} />
                </button>
              </div>

              {/* Images */}
              {selectedAd.images && selectedAd.images.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">
                    الصور
                  </h3>
                  <div className="space-y-4">
                    {selectedAd.images.map((image, index) => (
                      <div key={index} className="relative">
                        <img
                          src={image.url}
                          alt={`${selectedAd.companyName} - ${index + 1}`}
                          className="w-[40%] h-48 object-cover rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800">
                    معلومات الشركة
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <FaBuilding className="text-[hsl(173,100%,25%)]" />
                      <div>
                        <p className="text-sm text-gray-500">اسم الشركة</p>
                        <p className="font-medium">{selectedAd.companyName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <FaTag className="text-[hsl(173,100%,25%)]" />
                      <div>
                        <p className="text-sm text-gray-500">القسم</p>
                        <p className="font-medium">
                          {getCategoryLabel(selectedAd.category)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800">
                    معلومات الاتصال
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <FaEnvelope className="text-[hsl(173,100%,25%)]" />
                      <div>
                        <p className="text-sm text-gray-500">
                          البريد الإلكتروني
                        </p>
                        <p className="font-medium">{selectedAd.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <FaPhone className="text-[hsl(173,100%,25%)]" />
                      <div>
                        <p className="text-sm text-gray-500">رقم الجوال</p>
                        <p className="font-medium">{selectedAd.phone}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Content */}
              {selectedAd.content && (
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">
                    محتوى الإعلان
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {selectedAd.content}
                    </p>
                  </div>
                </div>
              )}

              {/* Custom Fields */}
              {selectedAd.customFieldValues &&
                Object.keys(selectedAd.customFieldValues).length > 0 && (
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">
                      الحقول المخصصة
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.entries(selectedAd.customFieldValues).map(
                        ([fieldId, value]) => {
                          const fieldData = customFields[fieldId];
                          const fieldLabel = fieldData
                            ? fieldData.label
                            : fieldId;
                          return (
                            <div
                              key={fieldId}
                              className="flex items-center gap-3"
                            >
                              <div className="flex-1">
                                <p className="text-sm text-gray-500">
                                  {fieldLabel}
                                </p>
                                <p className="font-medium">
                                  {typeof value === "boolean"
                                    ? value
                                      ? "نعم"
                                      : "لا"
                                    : String(value)}
                                </p>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

              {/* Status Actions */}
              {selectedAd.status === "pending" && (
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">
                    إجراءات المراجعة
                  </h3>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        handleStatusUpdate(selectedAd.id, "approved");
                        setShowModal(false);
                      }}
                      className="flex-1 cursor-pointer bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors duration-300 flex items-center justify-center gap-2"
                    >
                      <FaCheck />
                      موافقة
                    </button>
                    <button
                      onClick={() => {
                        handleStatusUpdate(selectedAd.id, "rejected");
                        setShowModal(false);
                      }}
                      className="flex-1 cursor-pointer bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors duration-300 flex items-center justify-center gap-2"
                    >
                      <FaTimes />
                      رفض
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setShowModal(false)}
                  className="w-full cursor-pointer bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors duration-300"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminAdvertisements;
