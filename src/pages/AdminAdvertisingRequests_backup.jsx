import React, { useState, useEffect } from "react";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";
import { FaEye, FaDownload, FaCheck, FaTimes, FaClock, FaBuilding, FaPhone, FaEnvelope } from "react-icons/fa";

const AdminAdvertisingRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState("all"); // all, pending, approved, rejected

  useEffect(() => {
    const q = query(collection(db, "advertisingRequests"), orderBy("submittedAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(requestsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleStatusUpdate = async (requestId, newStatus) => {
    try {
      await updateDoc(doc(db, "advertisingRequests", requestId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {

    }
  };

  const filteredRequests = requests.filter(request => {
    if (filter === "all") return true;
    return request.status === filter;
  });

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: "bg-yellow-100 text-yellow-800", icon: <FaClock />, text: "في الانتظار" },
      approved: { color: "bg-green-100 text-green-800", icon: <FaCheck />, text: "موافق عليه" },
      rejected: { color: "bg-red-100 text-red-800", icon: <FaTimes />, text: "مرفوض" }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.icon}
        {config.text}
      </span>
    );
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "غير محدد";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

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
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
            طلبات الإعلان
          </h1>
          <div className="flex gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            >
              <option value="all">جميع الطلبات</option>
              <option value="pending">في الانتظار</option>
              <option value="approved">موافق عليه</option>
              <option value="rejected">مرفوض</option>
            </select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-[hsl(173,100%,25%)]">{requests.length}</div>
            <div className="text-gray-600">إجمالي الطلبات</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-yellow-600">
              {requests.filter(r => r.status === "pending").length}
            </div>
            <div className="text-gray-600">في الانتظار</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-green-600">
              {requests.filter(r => r.status === "approved").length}
            </div>
            <div className="text-gray-600">موافق عليه</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-red-600">
              {requests.filter(r => r.status === "rejected").length}
            </div>
            <div className="text-gray-600">مرفوض</div>
          </div>
        </div>

        {/* Requests Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الشركة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    جهة الاتصال
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    رقم الطلب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الحالة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    تاريخ التقديم
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRequests.map((request) => (
                  <tr key={request.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FaBuilding className="h-5 w-5 text-gray-400 ml-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {request.companyName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {request.country}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{request.contactPerson}</div>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        <FaPhone className="h-3 w-3" />
                        {request.contactPhone}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        <FaEnvelope className="h-3 w-3" />
                        {request.officialEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {request.requestId}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(request.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(request.submittedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedRequest(request);
                            setShowModal(true);
                          }}
                          className="text-[hsl(173,100%,25%)] cursor-pointer hover:text-[hsl(173,100%,35%)]"
                        >
                          <FaEye />
                        </button>
                        {request.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(request.id, "approved")}
                              className="text-green-600 cursor-pointer hover:text-green-800"
                            >
                              <FaCheck />
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(request.id, "rejected")}
                              className="text-red-600 cursor-pointer hover:text-red-800"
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

        {/* Detail Modal */}
        {showModal && selectedRequest && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    تفاصيل طلب الإعلان - {selectedRequest.requestId}
                  </h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Company Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">معلومات الشركة</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>اسم الشركة:</strong> {selectedRequest.companyName}</p>
                      <p><strong>الاسم المختصر:</strong> {selectedRequest.shortName || "غير محدد"}</p>
                      <p><strong>البلد:</strong> {selectedRequest.country}</p>
                      <p><strong>الرقم التجاري:</strong> {selectedRequest.commercialNumber}</p>
                      <p><strong>رقم الترخيص:</strong> {selectedRequest.licenseNumber}</p>
                      <p><strong>انتهاء الترخيص:</strong> {selectedRequest.licenseExpiry}</p>
                      <p><strong>المقر الرئيسي:</strong> {selectedRequest.headquarters}</p>
                      {selectedRequest.branches && selectedRequest.branches.length > 0 && (
                        <p><strong>الفروع:</strong> {selectedRequest.branches.join(", ")}</p>
                      )}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">معلومات الاتصال</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>اسم جهة الاتصال:</strong> {selectedRequest.contactPerson}</p>
                      <p><strong>المسمى الوظيفي:</strong> {selectedRequest.jobTitle || "غير محدد"}</p>
                      <p><strong>رقم الهاتف:</strong> {selectedRequest.contactPhone}</p>
                      <p><strong>البريد الإلكتروني:</strong> {selectedRequest.officialEmail}</p>
                      <p><strong>الموقع الإلكتروني:</strong> {selectedRequest.website || "غير محدد"}</p>
                    </div>
                  </div>

                  {/* Services */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">الخدمات المطلوبة</h4>
                    <div className="text-sm">
                      {selectedRequest.services && Object.entries(selectedRequest.services)
                        .filter(([_key, value]) => value === true)
                        .map(([key, _value]) => (
                          <span key={key} className="inline-block bg-gray-100 px-2 py-1 rounded mr-2 mb-2">
                            {key}
                          </span>
                        ))}
                    </div>
                    <p><strong>مدة الحملة:</strong> {selectedRequest.campaignDuration}</p>
                    <p><strong>هدف الإعلان:</strong> {selectedRequest.adObjective}</p>
                  </div>

                  {/* Files */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">الملفات المرفقة</h4>
                    <div className="space-y-2 text-sm">
                      {selectedRequest.commercialLicenseUrl && (
                        <div className="flex items-center gap-2">
                          <FaDownload className="text-[hsl(173,100%,25%)]" />
                          <a
                            href={selectedRequest.commercialLicenseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            الترخيص التجاري
                          </a>
                        </div>
                      )}
                      {selectedRequest.tourismLicenseUrl && (
                        <div className="flex items-center gap-2">
                          <FaDownload className="text-[hsl(173,100%,25%)]" />
                          <a
                            href={selectedRequest.tourismLicenseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            ترخيص السياحة
                          </a>
                        </div>
                      )}
                      {selectedRequest.additionalDocsUrl && (
                        <div className="flex items-center gap-2">
                          <FaDownload className="text-[hsl(173,100%,25%)]" />
                          <a
                            href={selectedRequest.additionalDocsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            مستندات إضافية
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  {selectedRequest.status === "pending" && (
                    <>
                      <button
                        onClick={() => {
                          handleStatusUpdate(selectedRequest.id, "approved");
                          setShowModal(false);
                        }}
                        className="bg-green-600 cursor-pointer text-white px-4 py-2 rounded-md hover:bg-green-700"
                      >
                        موافقة
                      </button>
                      <button
                        onClick={() => {
                          handleStatusUpdate(selectedRequest.id, "rejected");
                          setShowModal(false);
                        }}
                        className="bg-red-600 cursor-pointer text-white px-4 py-2 rounded-md hover:bg-red-700"
                      >
                        رفض
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setShowModal(false)}
                    className="bg-gray-300 text-gray-700 cursor-pointer px-4 py-2 rounded-md hover:bg-gray-400"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminAdvertisingRequests;

