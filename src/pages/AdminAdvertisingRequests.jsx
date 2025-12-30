import React, { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";
import {
  FaEye,
  FaDownload,
  FaCheck,
  FaTimes,
  FaClock,
  FaBuilding,
  FaPhone,
  FaEnvelope,
  FaTrash,
} from "react-icons/fa";

const AdminAdvertisingRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState("all"); // all, pending, approved, rejected
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [requestToDelete, setRequestToDelete] = useState(null);

  // Function to get service name in the correct language
  const getServiceName = (serviceKey, language = "ar") => {
    const serviceNames = {
      ar: {
        hajj: "الحج",
        umrah: "العمرة",
        hotels: "الفنادق",
        transport: "النقل",
        visas: "التأشيرات",
        tours: "الجولات",
        flights: "الطيران",
        other: "أخرى",
      },
      en: {
        hajj: "Hajj",
        umrah: "Umrah",
        hotels: "Hotels",
        transport: "Transportation",
        visas: "Visas",
        tours: "Tours",
        flights: "Flights",
        other: "Other",
      },
    };
    return serviceNames[language]?.[serviceKey] || serviceKey;
  };

  useEffect(() => {
    const q = query(
      collection(db, "advertisingRequests"),
      orderBy("submittedAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setRequests(requestsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleStatusUpdate = async (requestId, newStatus) => {
    try {
      // Update the status in Firebase
      await updateDoc(doc(db, "advertisingRequests", requestId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });

      // Send email notification to the user
      const requestData = requests.find((req) => req.id === requestId);
      if (requestData && requestData.officialEmail) {
        try {
          await fetch("/.netlify/functions/send-status-notification", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              requestData,
              status: newStatus,
              translations: {}, // Translations are now handled within the Netlify function
            }),
          });

        } catch (error) {

        }
      }
    } catch (error) {

    }
  };

  const handleDeleteRequest = async (requestId) => {
    try {
      // Delete the request from Firebase
      await deleteDoc(doc(db, "advertisingRequests", requestId));

      // Close the confirmation modal
      setShowDeleteConfirm(false);
      setRequestToDelete(null);
    } catch (error) {

    }
  };

  const confirmDelete = (request) => {
    setRequestToDelete(request);
    setShowDeleteConfirm(true);
  };

  const filteredRequests = requests.filter((request) => {
    if (filter === "all") return true;
    return request.status === filter;
  });

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: {
        color: "bg-yellow-100 text-yellow-800",
        icon: <FaClock />,
        text: "في الانتظار",
      },
      approved: {
        color: "bg-green-100 text-green-800",
        icon: <FaCheck />,
        text: "موافق عليه",
      },
      rejected: {
        color: "bg-red-100 text-red-800",
        icon: <FaTimes />,
        text: "مرفوض",
      },
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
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
      minute: "2-digit",
    });
  };

  const formatSocialMediaUrl = (url) => {
    if (!url) return "";
    // If it already starts with http:// or https://, return as is
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    // Otherwise, prepend https://
    return `https://${url}`;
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
            <div className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {requests.length}
            </div>
            <div className="text-gray-600">إجمالي الطلبات</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-yellow-600">
              {requests.filter((r) => r.status === "pending").length}
            </div>
            <div className="text-gray-600">في الانتظار</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-green-600">
              {requests.filter((r) => r.status === "approved").length}
            </div>
            <div className="text-gray-600">موافق عليه</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-red-600">
              {requests.filter((r) => r.status === "rejected").length}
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
                      <div className="text-sm text-gray-900">
                        {request.contactPerson}
                      </div>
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
                          title="عرض التفاصيل"
                        >
                          <FaEye />
                        </button>
                        {request.status === "pending" && (
                          <>
                            <button
                              onClick={() =>
                                handleStatusUpdate(request.id, "approved")
                              }
                              className="text-green-600 cursor-pointer hover:text-green-800"
                              title="موافقة"
                            >
                              <FaCheck />
                            </button>
                            <button
                              onClick={() =>
                                handleStatusUpdate(request.id, "rejected")
                              }
                              className="text-red-600 cursor-pointer hover:text-red-800"
                              title="رفض"
                            >
                              <FaTimes />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => confirmDelete(request)}
                          className="text-red-600 cursor-pointer hover:text-red-800"
                          title="حذف"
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
                    className="text-gray-400 cursor-pointer hover:text-gray-600"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Company Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      معلومات الشركة
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>اسم الشركة:</strong>{" "}
                        {selectedRequest.companyName}
                      </p>
                      <p>
                        <strong>الاسم المختصر:</strong>{" "}
                        {selectedRequest.shortName || "غير محدد"}
                      </p>
                      <p>
                        <strong>البلد:</strong> {selectedRequest.country}
                      </p>
                      <p>
                        <strong>الرقم التجاري:</strong>{" "}
                        {selectedRequest.commercialNumber}
                      </p>
                      <p>
                        <strong>رقم الترخيص:</strong>{" "}
                        {selectedRequest.licenseNumber}
                      </p>
                      <p>
                        <strong>انتهاء الترخيص:</strong>{" "}
                        {selectedRequest.licenseExpiry}
                      </p>
                      <p>
                        <strong>المقر الرئيسي:</strong>{" "}
                        {selectedRequest.headquarters}
                      </p>
                      {selectedRequest.branches &&
                        selectedRequest.branches.length > 0 && (
                          <p>
                            <strong>الفروع:</strong>{" "}
                            {selectedRequest.branches.join(", ")}
                          </p>
                        )}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      معلومات الاتصال
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>اسم جهة الاتصال:</strong>{" "}
                        {selectedRequest.contactPerson}
                      </p>
                      <p>
                        <strong>المسمى الوظيفي:</strong>{" "}
                        {selectedRequest.jobTitle || "غير محدد"}
                      </p>
                      <p>
                        <strong>رقم الهاتف:</strong>{" "}
                        {selectedRequest.contactPhone}
                      </p>
                      <p>
                        <strong>البريد الإلكتروني:</strong>{" "}
                        {selectedRequest.officialEmail}
                      </p>
                      <p>
                        <strong>الموقع الإلكتروني:</strong>{" "}
                        {selectedRequest.website ? (
                          <a
                            href={formatSocialMediaUrl(selectedRequest.website)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            {selectedRequest.website}
                          </a>
                        ) : (
                          "غير محدد"
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Services */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      الخدمات المطلوبة ({selectedRequest.language || "ar"} -{" "}
                      {selectedRequest.language === "en" ? "English" : "Arabic"}
                      )
                    </h4>
                    <div className="text-sm">
                      {selectedRequest.services &&
                        Object.entries(selectedRequest.services)
                          .filter(([_key, value]) => value === true)
                          .map(([key, _value]) => (
                            <span
                              key={key}
                              className="inline-block bg-gray-100 px-2 py-1 rounded mr-2 mb-2"
                            >
                              {getServiceName(
                                key,
                                selectedRequest.language || "ar"
                              )}
                            </span>
                          ))}
                    </div>
                    <p>
                      <strong>مدة الحملة:</strong>{" "}
                      {selectedRequest.campaignDuration}
                    </p>
                    <p>
                      <strong>هدف الإعلان:</strong>{" "}
                      {selectedRequest.adObjective}
                    </p>
                  </div>

                  {/* Social Media Accounts */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      حسابات وسائل التواصل الاجتماعي
                    </h4>
                    <div className="space-y-2 text-sm">
                      {selectedRequest.facebook && (
                        <p>
                          <strong>فيسبوك:</strong>{" "}
                          <a
                            href={formatSocialMediaUrl(
                              selectedRequest.facebook
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            {selectedRequest.facebook}
                          </a>
                        </p>
                      )}
                      {selectedRequest.twitter && (
                        <p>
                          <strong>تويتر:</strong>{" "}
                          <a
                            href={formatSocialMediaUrl(selectedRequest.twitter)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            {selectedRequest.twitter}
                          </a>
                        </p>
                      )}
                      {selectedRequest.instagram && (
                        <p>
                          <strong>إنستغرام:</strong>{" "}
                          <a
                            href={formatSocialMediaUrl(
                              selectedRequest.instagram
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            {selectedRequest.instagram}
                          </a>
                        </p>
                      )}
                      {selectedRequest.whatsapp && (
                        <p>
                          <strong>واتساب:</strong>{" "}
                          <a
                            href={formatSocialMediaUrl(
                              selectedRequest.whatsapp
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] hover:underline"
                          >
                            {selectedRequest.whatsapp}
                          </a>
                        </p>
                      )}
                      {!selectedRequest.facebook &&
                        !selectedRequest.twitter &&
                        !selectedRequest.instagram &&
                        !selectedRequest.whatsapp && (
                          <p className="text-gray-500">
                            لا توجد حسابات وسائل تواصل اجتماعي
                          </p>
                        )}
                    </div>
                  </div>

                  {/* Files */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-[hsl(173,100%,25%)]">
                      الملفات المرفقة
                    </h4>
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

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && requestToDelete && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
                  <FaTrash className="w-6 h-6 text-red-600" />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    تأكيد الحذف
                  </h3>
                  <p className="text-sm text-gray-500 mb-6">
                    هل أنت متأكد من حذف طلب الإعلان لشركة{" "}
                    <strong>{requestToDelete.companyName}</strong>؟
                    <br />
                    <span className="text-red-600">
                      لا يمكن التراجع عن هذا الإجراء.
                    </span>
                  </p>
                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setRequestToDelete(null);
                      }}
                      className="bg-gray-300 cursor-pointer text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={() => handleDeleteRequest(requestToDelete.id)}
                      className="bg-red-600 cursor-pointer text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
                    >
                      حذف
                    </button>
                  </div>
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
