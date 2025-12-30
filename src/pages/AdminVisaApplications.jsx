import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  query,
  orderBy,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";

const FIELD_LABELS = {
  name: "الاسم",
  email: "البريد الإلكتروني",
  phone: "رقم الهاتف",
  passport: "صورة جواز السفر",
  personalPhoto: "صورة شخصية",
  departureDate: "تاريخ الذهاب",
  returnDate: "تاريخ العودة",
  status: "الحالة",
  createdAt: "تاريخ الطلب",
};

const statusOptions = [
  {
    value: "pending",
    label: "قيد المراجعة",
    color: "bg-yellow-100 text-yellow-700",
  },
  { value: "approved", label: "مقبول", color: "bg-green-100 text-green-700" },
  { value: "rejected", label: "مرفوض", color: "bg-red-100 text-red-700" },
  {
    value: "processing",
    label: "قيد المعالجة",
    color: "bg-blue-100 text-blue-700",
  },
];

const RESERVED_KEYS = new Set([
  "id",
  "userId",
  "userEmail",
  "userName",
  "createdAt",
  "updatedAt",
  "status",
  "visaTitle",
]);

// Try to find a date value in an object by matching key patterns
const findDateValue = (obj, patterns) => {
  if (!obj) return null;
  const entries = Object.entries(obj);
  for (const [key, value] of entries) {
    const normalizedKey = String(key).trim();
    if (patterns.some((re) => re.test(normalizedKey))) {
      return value ?? null;
    }
  }
  return null;
};

const AdminVisaApplications = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [analytics, setAnalytics] = useState({
    totalApplications: 0,
    statusCounts: {},
    visaTypeCounts: {},
    monthlyTrends: [],
    recentApplications: 0,
  });

  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
        return;
      }

      // Check page-specific permission
      const hasPagePermission = await checkPagePermission(user, location.pathname);
      if (!hasPagePermission) {
        navigate("/admin/dashboard");
        return;
      }
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  useEffect(() => {
    const fetchApplications = async () => {
      setLoading(true);
      const q = query(
        collection(db, "visaApplications"),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(q);
      const apps = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setApplications(apps);

      // Calculate analytics
      calculateAnalytics(apps);
      setLoading(false);
    };
    fetchApplications();
  }, []);

  const calculateAnalytics = (apps) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Status counts
    const statusCounts = {};
    statusOptions.forEach((option) => {
      statusCounts[option.value] = 0;
    });

    // Visa type counts
    const visaTypeCounts = {};

    // Monthly trends (last 6 months)
    const monthlyTrends = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;
      monthlyTrends.push({
        month: monthKey,
        count: 0,
      });
    }

    let recentApplications = 0;

    apps.forEach((app) => {
      // Status counts
      const status = app.status || "pending";
      statusCounts[status] = (statusCounts[status] || 0) + 1;

      // Visa type counts
      const visaType = app.visaTitle || "غير محدد";
      visaTypeCounts[visaType] = (visaTypeCounts[visaType] || 0) + 1;

      // Recent applications (last 30 days)
      const createdAt = app.createdAt?.seconds
        ? new Date(app.createdAt.seconds * 1000)
        : new Date(app.createdAt);
      if (createdAt >= thirtyDaysAgo) {
        recentApplications++;
      }

      // Monthly trends
      const monthKey = `${createdAt.getFullYear()}-${String(
        createdAt.getMonth() + 1
      ).padStart(2, "0")}`;
      const trendIndex = monthlyTrends.findIndex((t) => t.month === monthKey);
      if (trendIndex !== -1) {
        monthlyTrends[trendIndex].count++;
      }
    });

    setAnalytics({
      totalApplications: apps.length,
      statusCounts,
      visaTypeCounts,
      monthlyTrends,
      recentApplications,
    });
  };

  const handleStatusUpdate = async (applicationId, newStatus) => {
    setUpdatingStatus(true);
    try {
      await updateDoc(doc(db, "visaApplications", applicationId), {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      const updatedApps = applications.map((app) =>
        app.id === applicationId ? { ...app, status: newStatus } : app
      );
      setApplications(updatedApps);
      calculateAnalytics(updatedApps);
    } catch (error) {

    }
    setUpdatingStatus(false);
  };

  const GREG_DATE_FMT = new Intl.DateTimeFormat("ar-EG-u-ca-gregory", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const formatDate = (input) => {
    if (!input) return "غير محدد";
    const format = (d) => GREG_DATE_FMT.format(d);
    // Firestore Timestamp
    if (typeof input === "object" && input.seconds) {
      const d = new Date(input.seconds * 1000);
      return format(d);
    }
    // Date instance
    if (input instanceof Date && !isNaN(input.getTime())) {
      return format(input);
    }
    // ISO or yyyy-mm-dd
    if (typeof input === "string") {
      const s = input.trim();
      // yyyy-mm-dd or ISO
      const isoMatch = /^\d{4}-\d{2}-\d{2}/.test(s);
      if (isoMatch) {
        const d = new Date(s);
        if (!isNaN(d.getTime())) return format(d);
      }
      // dd/mm/yyyy
      const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (dmy) {
        const [, dd, mm, yyyy] = dmy;
        const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
        if (!isNaN(d.getTime())) return format(d);
      }
      // Fallback to raw string
      return s || "غير محدد";
    }
    // Fallback
    try {
      const d = new Date(input);
      if (!isNaN(d.getTime())) return format(d);
    } catch {
      /* ignore invalid date */
    }
    return "غير محدد";
  };

  const getStatusColor = (status) => {
    const statusOption = statusOptions.find(
      (option) => option.value === status
    );
    return statusOption ? statusOption.color : "bg-gray-100 text-gray-700";
  };

  const getStatusLabel = (status) => {
    const statusOption = statusOptions.find(
      (option) => option.value === status
    );
    return statusOption ? statusOption.label : status;
  };

  const getNormalized = (app) => {
    const name = app.name || app["الاسم"] || app.userName || "غير محدد";
    const email =
      app.email || app["البريد الإلكتروني"] || app.userEmail || "غير محدد";
    const phone =
      app.phone ||
      app["رقم الهاتف"] ||
      app["الهاتف"] ||
      app["Phone"] ||
      app["phone"] ||
      app.customerPhone ||
      "";

    // Prefer canonical fields if present
    let depart = app.departureDate ?? null;
    let ret = app.returnDate ?? null;

    // If not found, try common Arabic/English label variants
    if (!depart) {
      depart = findDateValue(app, [
        /depart/i,
        /departure/i,
        /\bdate of travel\b/i,
        /الذهاب/,
        /تاريخ الذهاب/,
        /تاريخ السفر/,
      ]);
    }
    if (!ret) {
      ret = findDateValue(app, [/return/i, /عودة/i, /تاريخ العودة/]);
    }

    return { name, email, phone, depart, ret };
  };

  const renderArraySummary = (app) => {
    const arrayFields = Object.entries(app).filter(
      ([k, v]) => !RESERVED_KEYS.has(k) && Array.isArray(v) && v.length
    );
    if (!arrayFields.length) return null;
    return (
      <div className="flex flex-col gap-2 text-xs text-gray-600">
        {arrayFields.map(([k, v]) => (
          <div key={k}>
            <div className="font-medium mb-1">{k}:</div>
            <div className="flex flex-wrap gap-2">
              {v.map((x, i) => {
                const url =
                  x?.url || x?.file?.url || (typeof x === "string" ? x : "");
                const label =
                  x?.file?.name || x?.name || (url ? "صورة" : String(x));
                return url ? (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border rounded overflow-hidden"
                    title={label}
                  >
                    <img
                      src={url}
                      alt={label}
                      className="w-16 h-16 object-cover"
                    />
                  </a>
                ) : (
                  <span
                    key={i}
                    className="inline-block bg-gray-100 px-2 py-1 rounded"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center text-gray-500">جاري التحميل...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
          طلبات التأشيرات
        </h1>
        <div className="text-sm text-gray-600">
          إجمالي الطلبات: {applications.length}
        </div>
      </div>

      {/* Analytics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        {/* Total Applications */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                إجمالي الطلبات
              </p>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics.totalApplications}
              </p>
            </div>
          </div>
        </div>

        {/* Recent Applications */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">آخر 30 يوم</p>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics.recentApplications}
              </p>
            </div>
          </div>
        </div>

        {/* Pending Applications */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">قيد المراجعة</p>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics.statusCounts.pending || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Approved Applications */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">مقبولة</p>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics.statusCounts.approved || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Rejected Applications */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-red-100 text-red-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">مرفوضة</p>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics.statusCounts.rejected || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="text-center py-6 text-gray-500">
          لا توجد طلبات تأشيرات.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="bg-white rounded-lg shadow overflow-x-auto hidden md:block">
            <table className="min-w-full text-right">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 font-semibold">البيانات</th>
                  <th className="px-4 py-3 font-semibold">التأشيرة</th>
                  <th className="px-4 py-3 font-semibold">تواريخ السفر</th>
                  <th className="px-4 py-3 font-semibold">
                    مرفقات/حقول إضافية
                  </th>
                  <th className="px-4 py-3 font-semibold">الحالة</th>
                  <th className="px-4 py-3 font-semibold">تاريخ الطلب</th>
                  <th className="px-4 py-3 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => {
                  const info = getNormalized(application);
                  return (
                    <tr key={application.id} className="border-b">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-800">
                          {info.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          {info.email}
                        </div>
                        <div className="text-sm text-gray-600 flex items-center gap-1">
                          {/* <span
                            className="material-icons text-base align-middle"
                            style={{ fontSize: "16px" }}
                          >

                          </span> */}
                          {info.phone.replace(/\s+/g, "") || "-"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {application.visaTitle || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div>
                          <span className="font-medium">الذهاب:</span>{" "}
                          {formatDate(info.depart)}
                        </div>
                        <div>
                          <span className="font-medium">العودة:</span>{" "}
                          {formatDate(info.ret)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {renderArraySummary(application)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                            application.status
                          )}`}
                        >
                          {getStatusLabel(application.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatDate(application.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-2">
                          <button
                            className="text-blue-600 cursor-pointer hover:underline text-sm"
                            onClick={() => {
                              setSelectedApplication(application);
                              setShowModal(true);
                            }}
                          >
                            عرض التفاصيل
                          </button>
                          <select
                            value={application.status || "pending"}
                            onChange={(e) =>
                              handleStatusUpdate(application.id, e.target.value)
                            }
                            disabled={updatingStatus}
                            className="text-xs border rounded px-2 py-1"
                          >
                            {statusOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <button
                            className="text-red-600 hover:underline text-sm cursor-pointer"
                            onClick={async () => {
                              if (!window.confirm("هل تريد حذف هذا الطلب؟"))
                                return;
                              try {
                                await deleteDoc(
                                  doc(db, "visaApplications", application.id)
                                );
                                setApplications((prev) =>
                                  prev.filter((a) => a.id !== application.id)
                                );
                              } catch (err) {

                                alert("فشل حذف الطلب");
                              }
                            }}
                          >
                            حذف الطلب
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {applications.map((application) => {
              const info = getNormalized(application);
              return (
                <div
                  key={application.id}
                  className="bg-white rounded-lg shadow p-4 space-y-3"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-gray-800">
                          {info.name}
                        </p>
                        <p className="text-sm text-gray-500">{info.email}</p>
                        {info.phone && (
                          <p className="text-sm text-gray-500">{info.phone}</p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                          application.status
                        )}`}
                      >
                        {getStatusLabel(application.status)}
                      </span>
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                      <div>التأشيرة: {application.visaTitle || "-"}</div>
                      <div>الذهاب: {formatDate(info.depart)}</div>
                      <div>العودة: {formatDate(info.ret)}</div>
                    </div>
                  </div>
                  <div className="border-t pt-3 flex justify-between items-center">
                    <button
                      className="text-blue-600 hover:underline text-sm"
                      onClick={() => {
                        setSelectedApplication(application);
                        setShowModal(true);
                      }}
                    >
                      عرض التفاصيل
                    </button>
                    <select
                      value={application.status || "pending"}
                      onChange={(e) =>
                        handleStatusUpdate(application.id, e.target.value)
                      }
                      disabled={updatingStatus}
                      className="text-xs border rounded px-2 py-1"
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Application Details Modal */}
      {showModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-[hsl(173,100%,25%)]">
                  تفاصيل طلب التأشيرة
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">
                    معلومات أساسية
                  </h3>
                  <div className="space-y-2 text-sm">
                    {(() => {
                      const info = getNormalized(selectedApplication);
                      return (
                        <>
                          <div>
                            <span className="font-medium">الاسم:</span>{" "}
                            {info.name}
                          </div>
                          <div>
                            <span className="font-medium">
                              البريد الإلكتروني:
                            </span>{" "}
                            {info.email}
                          </div>
                          {info.phone && (
                            <div>
                              <span className="font-medium">الهاتف:</span>{" "}
                              {info.phone}
                            </div>
                          )}
                          <div>
                            <span className="font-medium">نوع التأشيرة:</span>{" "}
                            {selectedApplication.visaTitle || "-"}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">
                    تواريخ السفر
                  </h3>
                  <div className="space-y-2 text-sm">
                    {(() => {
                      const info = getNormalized(selectedApplication);
                      return (
                        <>
                          <div>
                            <span className="font-medium">تاريخ الذهاب:</span>{" "}
                            {formatDate(info.depart)}
                          </div>
                          <div>
                            <span className="font-medium">تاريخ العودة:</span>{" "}
                            {formatDate(info.ret)}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-800 mb-2">
                  جميع الحقول
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  {Object.entries(selectedApplication)
                    .filter(([k]) => !RESERVED_KEYS.has(k))
                    .map(([k, v]) => (
                      <div key={k} className="bg-gray-50 rounded p-2">
                        <div className="font-medium text-gray-700 mb-1">
                          {k}
                        </div>
                        {Array.isArray(v) ? (
                          <div className="flex flex-wrap gap-2">
                            {v.map((x, i) => {
                              const url =
                                x?.url ||
                                x?.file?.url ||
                                (typeof x === "string" ? x : "");
                              const label =
                                x?.file?.name ||
                                x?.name ||
                                (url ? "صورة" : String(x));
                              return url ? (
                                <a
                                  key={i}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-block border rounded overflow-hidden"
                                  title={label}
                                >
                                  <img
                                    src={url}
                                    alt={label}
                                    className="w-20 h-20 object-cover"
                                  />
                                </a>
                              ) : (
                                <span
                                  key={i}
                                  className="inline-block bg-gray-100 px-2 py-1 rounded"
                                >
                                  {label}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-gray-600 break-words">
                            {String(v)}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-4 border-t">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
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

export default AdminVisaApplications;
