import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  query,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { getPhoneNumber, getCustomerName, getCustomerEmail, formatPhoneNumber } from "../utils/userProfileUtils";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";
import { generateOrderId, calculateCreationOrder } from "../utils/orderUtils";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useLocation } from "react-router-dom";

const AdminVisaPayments = () => {
  const [visaApplications, setVisaApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exchangeRate, setExchangeRate] = useState("");
  const { currentUser } = useAuth();

  // Load exchange rate when component mounts and set up real-time listener
  useEffect(() => {
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Set up real-time listener for exchange rate changes
    const unsubscribe = onSnapshot(
      settingsRef,
      (doc) => {
        if (doc.exists() && doc.data().rate) {
          const rate = doc.data().rate;

          setExchangeRate(rate);
        } else {
          // If no settings document exists, create it with default rate
          setDoc(settingsRef, {
            rate: 13.5,
            updatedAt: new Date().toISOString(),
          })
            .then(() => {

            })
            .catch((err) => {

            });
        }
      },
      (error) => {

      }
    );

    // Cleanup listener on component unmount
    return () => unsubscribe();
  }, []);

  const applicationStatuses = [
    { value: "pending", label: "قيد المراجعة" },
    { value: "approved", label: "مقبول" },
    { value: "rejected", label: "مرفوض" },
    { value: "completed", label: "مكتمل" },
  ];

  const paymentStatuses = [
    { value: "paid", label: "مدفوع" },
    { value: "unpaid", label: "غير مدفوع" },
    { value: "pending_review", label: "جاري مراجعة الحوالة" },
  ];

  const navigate = useNavigate();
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

      // User has permission, fetch data
      fetchVisaApplications();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchVisaApplications = async () => {
    try {
      setLoading(true);
      setError("");
      const applicationsQuery = query(collection(db, "visaApplications"));
      const applicationsSnapshot = await getDocs(applicationsQuery);
      const applicationsData = applicationsSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          tempApplicationStatus: undefined,
          tempPaymentStatus: undefined,
        }))
        .filter((application) => {
          // Only show visa applications with required fields
          return (
            application.visaTitle &&
            application.customerName &&
            application.receiptImage
          );
        })
        .sort((a, b) => {
          // Sort by newest first
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

      // Calculate creation order and generate order IDs
      // Visa applications are in visaApplications collection
      const allVisaApplications = applicationsData;
      const applicationsWithOrderId = applicationsData.map((application) => {
        const creationOrder = calculateCreationOrder(application.id, allVisaApplications);
        const orderId = generateOrderId(
          {
            ...application,
            productType: "visa",
          },
          creationOrder
        );
        return {
          ...application,
          creationOrder,
          orderId,
        };
      });

      if (applicationsWithOrderId.length === 0) {

      }
      setVisaApplications(applicationsWithOrderId);
    } catch (err) {

      setError("حدث خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (applicationId, newStatus, type) => {
    try {

      const applicationRef = doc(db, "visaApplications", applicationId);
      const updateField =
        type === "application" ? "applicationStatus" : "paymentStatus";

      // Get the current application data
      const application = visaApplications.find((a) => a.id === applicationId);
      if (!application) {

        return;
      }

      // Prepare the update object
      const updateData = {
        [updateField]: newStatus,
        updatedAt: new Date().toISOString(),
        lastStatusUpdate: new Date().toISOString(),
        lastStatusUpdateType: type,
        previousStatus: application[updateField],
      };

      // If marking as paid, ensure we clear the pending_review status
      if (type === "payment" && newStatus === "paid") {
        updateData.paymentStatus = "paid";
        updateData.applicationStatus = "approved";
      }

      // Update Firestore
      await updateDoc(applicationRef, updateData);

      // Update local state and clear temporary status
      setVisaApplications((prevApplications) => {
        const updatedApplications = prevApplications.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                [updateField]: newStatus,
                [`temp${
                  type === "application" ? "Application" : "Payment"
                }Status`]: undefined,
              }
            : a
        );
        return updatedApplications;
      });

      // Show success message
      const statusLabel =
        type === "application"
          ? applicationStatuses.find((s) => s.value === newStatus)?.label
          : paymentStatuses.find((s) => s.value === newStatus)?.label;

      alert(
        `تم تحديث ${
          type === "application" ? "حالة الطلب" : "حالة الدفع"
        } إلى ${statusLabel}`
      );

      // Refresh the data
      await fetchVisaApplications();
    } catch (err) {

      setError("حدث خطأ في تحديث الحالة");
    }
  };

  const handleDeleteApplication = async (applicationId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
      try {
        const applicationRef = doc(db, "visaApplications", applicationId);
        await deleteDoc(applicationRef);

        // Update local state
        setVisaApplications((prevApplications) =>
          prevApplications.filter(
            (application) => application.id !== applicationId
          )
        );
      } catch (err) {

        setError("حدث خطأ في حذف الطلب");
      }
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        <h1 className="text-2xl font-bold mb-6 text-[hsl(173,100%,25%)]">
          مدفوعات التأشيرات
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الطلبات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {visaApplications.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المدفوعة</h3>
            <p className="text-2xl font-bold text-green-600">
              {
                visaApplications.filter((a) => a.paymentStatus === "paid")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد المراجعة</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {
                visaApplications.filter(
                  (a) => a.applicationStatus === "pending"
                ).length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المقبولة</h3>
            <p className="text-2xl font-bold text-blue-600">
              {
                visaApplications.filter(
                  (a) => a.applicationStatus === "approved"
                ).length
              }
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm">
                  <th className="py-3 px-4 text-right">رقم الطلب</th>
                  <th className="py-3 px-4 text-right">اسم العميل</th>
                  <th className="py-3 px-4 text-right">رقم الهاتف</th>
                  <th className="py-3 px-4 text-right">نوع التأشيرة</th>
                  <th className="py-3 px-4 text-right">التاريخ</th>
                  <th className="py-3 px-4 text-right">صورة الإيصال</th>
                  <th className="py-3 px-4 text-right">حالة الطلب</th>
                  <th className="py-3 px-4 text-right">حالة الدفع</th>
                  <th className="py-3 px-4 text-right">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visaApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {application.orderId || "غير محدد"}
                      </span>
                    </td>
                    <td className="py-3 px-4 relative group text-sm">
                      <div className="flex items-center">
                        <span>{getCustomerName(application)}</span>
                        <div className="cursor-help">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5 text-gray-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <div className="absolute hidden group-hover:block bg-black text-white text-sm p-2 rounded shadow-lg w-64 z-50 -mt-2 right-0">
                            <p>
                              البريد: {application.customerEmail || "غير محدد"}
                            </p>
                            <p>
                              الهاتف:{" "}
                              {formatPhoneNumber(getPhoneNumber(application))}
                            </p>
                          </div>
                        </div>
                      </div>
                    </td>
                                        <td className="py-3 px-4 text-sm">
                      {formatPhoneNumber(getPhoneNumber(application))}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {application.visaTitle}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {(() => {
                        const { date, time } = formatGregorianDateTime(
                          application.createdAt || application.updatedAt
                        );
                        return (
                          <div className="flex flex-col leading-tight">
                            <span className="font-medium text-gray-800">
                              {date}
                            </span>
                            <span className="text-xs text-gray-500" dir="ltr">
                              {time}
                            </span>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-sm min-w-[150px]">
                      {application.receiptImage ? (
                        <div className="flex flex-col items-center">
                          <img
                            src={application.receiptImage}
                            alt="إيصال"
                            className="w-20 h-20 object-cover rounded-lg mb-1 cursor-pointer"
                            onClick={() =>
                              window.open(application.receiptImage, "_blank")
                            }
                          />
                          <a
                            href={application.receiptImage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            عرض الصورة
                          </a>
                        </div>
                      ) : (
                        <span className="text-gray-400">لا يوجد إيصال</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm min-w-[130px]">
                      <div className="flex flex-col gap-2">
                        <select
                          value={
                            application.tempApplicationStatus ||
                            application.applicationStatus ||
                            "pending"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;

                            setVisaApplications((prevApplications) =>
                              prevApplications.map((a) =>
                                a.id === application.id
                                  ? { ...a, tempApplicationStatus: newStatus }
                                  : a
                              )
                            );
                          }}
                          className="w-full py-2 px-4 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[hsl(173,100%,25%)]"
                        >
                          {applicationStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {application.tempApplicationStatus !== undefined &&
                          application.tempApplicationStatus !==
                            application.applicationStatus && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `هل أنت متأكد من تغيير حالة الطلب إلى ${
                                      applicationStatuses.find(
                                        (s) =>
                                          s.value ===
                                          application.tempApplicationStatus
                                      )?.label
                                    }؟`
                                  )
                                ) {
                                  handleStatusChange(
                                    application.id,
                                    application.tempApplicationStatus,
                                    "application"
                                  );
                                }
                              }}
                              className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                            >
                              تأكيد
                            </button>
                          )}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-sm min-w-[130px]">
                      <div className="flex flex-col gap-2">
                        <select
                          value={
                            application.tempPaymentStatus ||
                            application.paymentStatus ||
                            "unpaid"
                          }
                          onChange={(e) => {
                            const newStatus = e.target.value;

                            setVisaApplications((prevApplications) =>
                              prevApplications.map((a) =>
                                a.id === application.id
                                  ? { ...a, tempPaymentStatus: newStatus }
                                  : a
                              )
                            );
                          }}
                          className="w-full py-2 px-4 text-sm border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2"
                        >
                          {paymentStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        {application.tempPaymentStatus !== undefined &&
                          application.tempPaymentStatus !==
                            application.paymentStatus && (
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `هل أنت متأكد من تغيير حالة الدفع إلى ${
                                      paymentStatuses.find(
                                        (s) =>
                                          s.value ===
                                          application.tempPaymentStatus
                                      )?.label
                                    }؟`
                                  )
                                ) {
                                  handleStatusChange(
                                    application.id,
                                    application.tempPaymentStatus,
                                    "payment"
                                  );
                                }
                              }}
                              className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                            >
                              تأكيد
                            </button>
                          )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <button
                        onClick={() => handleDeleteApplication(application.id)}
                        className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-lg transition-colors"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminVisaPayments;
