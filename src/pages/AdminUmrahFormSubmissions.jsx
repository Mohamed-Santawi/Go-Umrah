import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  query,
  getDocs,
  doc,
  deleteDoc,
  updateDoc,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import {
  getPhoneNumber,
  getCustomerName,
  formatPhoneNumber,
} from "../utils/userProfileUtils";

const AdminUmrahFormSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const { currentUser } = useAuth();

  const navigate = useNavigate();

  // Status options
  const statusOptions = [
    {
      value: "pending",
      label: "قيد الانتظار",
      color: "text-yellow-600 bg-yellow-100",
    },
    {
      value: "processing",
      label: "قيد المعالجة",
      color: "text-blue-600 bg-blue-100",
    },
    { value: "confirmed", label: "مؤكد", color: "text-green-600 bg-green-100" },
    {
      value: "completed",
      label: "مكتمل",
      color: "text-purple-600 bg-purple-100",
    },
    { value: "cancelled", label: "ملغي", color: "text-red-600 bg-red-100" },
  ];

  useEffect(() => {
    if (!currentUser || currentUser.email !== "taw3iaaa@gmail.com") {
      navigate("/admin/login");
      return;
    }
    fetchSubmissions();
  }, [currentUser, navigate]);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      setError("");

      console.log("🔍 Starting to fetch umrahFormSubmissions...");

      const submissionsQuery = query(
        collection(db, "umrahFormSubmissions"),
        orderBy("createdAt", "desc")
      );

      console.log("🔍 Query created, executing...");

      const submissionsSnapshot = await getDocs(submissionsQuery);
      console.log("🔍 Snapshot received, processing data...");

      const submissionsData = submissionsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().status || "pending", // Default status
      }));

      console.log("✅ Fetched Umrah form submissions:", submissionsData);

      if (submissionsData.length === 0) {
        console.log("📝 No submissions found in collection");
        setError("لا توجد تقديمات في الوقت الحالي");
      } else {
        setError(""); // Clear any previous errors
      }

      setSubmissions(submissionsData);
    } catch (err) {
      console.error("❌ Error fetching submissions:", err);
      console.error("❌ Error details:", {
        code: err.code,
        message: err.message,
        stack: err.stack,
      });

      if (err.code === "permission-denied") {
        setError("لا تملك صلاحية الوصول لهذه البيانات");
      } else if (err.code === "not-found") {
        setError("المجموعة غير موجودة - تأكد من وجود بيانات التقديم");
      } else {
        setError(`حدث خطأ في تحميل البيانات: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubmission = async (submissionId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا التقديم؟")) {
      try {
        const submissionRef = doc(db, "umrahFormSubmissions", submissionId);
        await deleteDoc(submissionRef);

        setSubmissions((prevSubmissions) =>
          prevSubmissions.filter((submission) => submission.id !== submissionId)
        );

        alert("تم حذف التقديم بنجاح");
      } catch (err) {
        console.error("Error deleting submission:", err);
        setError("حدث خطأ في حذف التقديم");
      }
    }
  };

  const handleStatusChange = async (submissionId, newStatus) => {
    try {
      const submissionRef = doc(db, "umrahFormSubmissions", submissionId);
      await updateDoc(submissionRef, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });

      setSubmissions((prevSubmissions) =>
        prevSubmissions.map((submission) =>
          submission.id === submissionId
            ? { ...submission, status: newStatus }
            : submission
        )
      );

      alert("تم تحديث حالة الطلب بنجاح");
    } catch (err) {
      console.error("Error updating status:", err);
      setError("حدث خطأ في تحديث حالة الطلب");
    }
  };

  const handleViewDetails = (submission) => {
    setSelectedSubmission(submission);
    setShowDetailsModal(true);
  };

  // Helper function to render checkbox data with "other" options
  const renderCheckboxData = (formData, fieldName) => {
    const selectedValues = formData?.[fieldName] || [];
    const otherText = formData?.[`${fieldName}_other_text`];

    if (!Array.isArray(selectedValues) || selectedValues.length === 0) {
      return "غير محدد";
    }

    const items = [...selectedValues];

    // Add "other" text if it exists
    if (otherText && formData?.[`${fieldName}_other`]) {
      items.push(`أخرى: ${otherText}`);
    }

    return (
      <ol className="list-decimal list-inside space-y-1 text-sm">
        {items.map((item, index) => (
          <li key={index} className="text-gray-700">
            {item}
          </li>
        ))}
      </ol>
    );
  };

  // Helper function to find notes field
  const findNotesField = (formData) => {
    const possibleNotesFields = [
      "هل لديك ملاحظات إضافية على البرنامج أو مقترحات تساعدنا على تحسين الخدمة؟",
      "هل لديك ملاحظات إضافية على البرنامج أو مقترحات تساعدنا - تحسين الخدمة؟",
      "هل لديك ملاحظات إضافية على البرنامج أو مقترحات تساعدنا؟",
      "ملاحظات إضافية",
      "ملاحظات",
      "هل لديك ملاحظات إضافية؟",
      "ملاحظات على البرنامج",
    ];

    for (const fieldName of possibleNotesFields) {
      if (formData?.[fieldName]) {
        return formData[fieldName];
      }
    }

    // Also check for any field containing "ملاحظات" or "notes"
    for (const [key, value] of Object.entries(formData || {})) {
      if (
        (key.includes("ملاحظات") || key.includes("notes")) &&
        value &&
        typeof value === "string" &&
        value.trim().length > 0
      ) {
        return value;
      }
    }

    return null;
  };

  const renderFormDataTable = (formData) => {
    if (!formData) return <p className="text-gray-500">لا توجد بيانات</p>;

    // Define the order of fields to display
    const fieldOrder = [
      "اسم المعتمر",
      "رقم الجوال",
      "رقم الهاتف",
      "البريد الإلكتروني",
      "تاريخ السفر المطلوب",
      "عدد البالغين",
      "عدد الاطفال",
      "عدد الرضع",
      "مدة الفترة المدنية",
      "مدة الفترة المكية",
      "مدة الفترة المكيه",
      "مدة البرنامج",
      "إختر الخدمات المطلوبة",
      "إختر الفنادق المطلوبة",
    ];

    // Filter out "_other" fields and sort entries: ordered fields first, then others
    const filteredEntries = Object.entries(formData).filter(([key]) =>
      !key.includes('_other')
    );

    const sortedEntries = filteredEntries.sort(([keyA], [keyB]) => {
      const indexA = fieldOrder.indexOf(keyA);
      const indexB = fieldOrder.indexOf(keyB);

      // If both are in the order list, sort by their position
      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB;
      }
      // If only A is in the order list, A comes first
      if (indexA !== -1) return -1;
      // If only B is in the order list, B comes first
      if (indexB !== -1) return 1;
      // If neither is in the order list, sort alphabetically
      return keyA.localeCompare(keyB, "ar");
    });

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 rounded-lg">
          <thead>
            <tr className="bg-gray-50">
              <th className="py-2 px-4 text-right border-b">الحقل</th>
              <th className="py-2 px-4 text-right border-b">القيمة</th>
            </tr>
          </thead>
          <tbody>
            {sortedEntries.map(([key, value]) => (
              <tr key={key} className="border-b hover:bg-gray-50">
                <td className="py-2 px-4 font-semibold text-[hsl(173,100%,25%)]">
                  {key}
                </td>
                <td className="py-2 px-4">
                  {Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "object" && value !== null
                    ? JSON.stringify(value, null, 2)
                    : value || "غير محدد"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Calculate analytics
  const calculateAnalytics = () => {
    const totalSubmissions = submissions.length;
    const todaySubmissions = submissions.filter((s) => {
      const today = new Date().toDateString();
      const submissionDate = new Date(s.createdAt).toDateString();
      return today === submissionDate;
    }).length;

    const statusCounts = statusOptions.reduce((acc, status) => {
      acc[status.value] = submissions.filter(
        (s) => s.status === status.value
      ).length;
      return acc;
    }, {});

    const avgAdults =
      totalSubmissions > 0
        ? Math.round(
            submissions.reduce((sum, s) => {
              const adults = parseInt(s.tripFormData?.["عدد البالغين"]) || 0;
              return sum + adults;
            }, 0) / totalSubmissions
          )
        : 0;

    const avgChildren =
      totalSubmissions > 0
        ? Math.round(
            submissions.reduce((sum, s) => {
              const children = parseInt(s.tripFormData?.["عدد الاطفال"]) || 0;
              return sum + children;
            }, 0) / totalSubmissions
          )
        : 0;

    return {
      totalSubmissions,
      todaySubmissions,
      statusCounts,
      avgAdults,
      avgChildren,
    };
  };

  const analytics = calculateAnalytics();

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
          تقديمات نموذج العمرة
        </h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي التقديمات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {analytics.totalSubmissions}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">اليوم</h3>
            <p className="text-2xl font-bold text-green-600">
              {analytics.todaySubmissions}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {analytics.statusCounts.pending}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">مؤكد</h3>
            <p className="text-2xl font-bold text-green-600">
              {analytics.statusCounts.confirmed}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">متوسط البالغين</h3>
            <p className="text-2xl font-bold text-blue-600">
              {analytics.avgAdults}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">متوسط الأطفال</h3>
            <p className="text-2xl font-bold text-purple-600">
              {analytics.avgChildren}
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
                  <th className="py-3 px-4 text-right">اسم المعتمر</th>
                  <th className="py-3 px-4 text-right">رقم الجوال</th>
                  <th className="py-3 px-4 text-right">تاريخ السفر المطلوب</th>
                  <th className="py-3 px-4 text-right">عدد البالغين</th>
                  <th className="py-3 px-4 text-right">عدد الاطفال</th>
                  <th className="py-3 px-4 text-right">عدد الرضع</th>
                  <th className="py-3 px-4 text-right">مدة الفترة المدنية</th>
                  <th className="py-3 px-4 text-right">مدة الفترة المكية</th>
                  <th className="py-3 px-4 text-right">مدة البرنامج</th>
                  <th className="py-3 px-4 text-right">الخدمات المطلوبة</th>
                  <th className="py-3 px-4 text-right">الفنادق المطلوبة</th>
                  <th className="py-3 px-4 text-right">الملاحظات</th>
                  <th className="py-3 px-4 text-right">حالة الطلب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {submissions.map((submission) => (
                  <tr key={submission.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["اسم المعتمر"] || "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["رقم الجوال"] ||
                        submission.tripFormData?.["رقم الهاتف"] ||
                        "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["تاريخ السفر المطلوب"] ||
                        "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["عدد البالغين"] || "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["عدد الاطفال"] || "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["عدد الرضع"] || "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["مدة الفترة المدنية"] ||
                        "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["مدة الفترة المكية"] ||
                        submission.tripFormData?.["مدة الفترة المكيه"] ||
                        submission.tripFormData?.["الفترة المكية"] ||
                        "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {submission.tripFormData?.["مدة البرنامج"] ||
                        submission.tripFormData?.["الفترة البرنامج"] ||
                        "غير محدد"}
                    </td>
                    <td className="py-3 px-4 text-sm max-w-xs">
                      {renderCheckboxData(
                        submission.tripFormData,
                        "إختر الخدمات المطلوبة"
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm max-w-xs">
                      {renderCheckboxData(
                        submission.tripFormData,
                        "إختر الفنادق المطلوبة"
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm max-w-xs">
                      {(() => {
                        const notes = findNotesField(submission.tripFormData);
                        if (
                          notes &&
                          typeof notes === "string" &&
                          notes.length > 0
                        ) {
                          return notes.length > 50
                            ? notes.substring(0, 50) + "..."
                            : notes;
                        }
                        return "غير محدد";
                      })()}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="flex flex-col gap-2">
                        <select
                          value={submission.status || "pending"}
                          onChange={(e) =>
                            handleStatusChange(submission.id, e.target.value)
                          }
                          className={`px-3 py-1 rounded-lg text-sm font-medium border-0 ${
                            statusOptions.find(
                              (s) =>
                                s.value === (submission.status || "pending")
                            )?.color
                          }`}
                        >
                          {statusOptions.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleViewDetails(submission)}
                            className="text-blue-600 cursor-pointer hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded text-xs transition-colors"
                          >
                            عرض التفاصيل
                          </button>
                          <button
                            onClick={() =>
                              handleDeleteSubmission(submission.id)
                            }
                            className="text-red-600 cursor-pointer hover:text-red-800 bg-red-50 hover:bg-red-100 px-2 py-1 rounded text-xs transition-colors"
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Details Modal */}
        {showDetailsModal && selectedSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-4xl p-6 relative max-h-[90vh] overflow-y-auto">
              <button
                className="absolute top-3 left-3 cursor-pointer text-gray-500 hover:text-red-600 text-2xl"
                onClick={() => setShowDetailsModal(false)}
                aria-label="إغلاق"
              >
                ×
              </button>

              <h2 className="text-2xl font-bold mb-6 text-center text-[hsl(173,100%,25%)]">
                تفاصيل التقديم
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Form Data - Make this the primary section */}
                <div className="md:col-span-2">
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    بيانات النموذج المقدمة
                  </h3>
                  <div className="max-h-96 overflow-y-auto">
                    {renderFormDataTable(selectedSubmission.tripFormData)}
                  </div>

                  {/* Debug section - show all field names */}
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm text-gray-600 font-medium">
                      عرض جميع أسماء الحقول (للتصحيح)
                    </summary>
                    <div className="mt-2 p-3 bg-gray-100 rounded text-xs">
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(
                          Object.keys(selectedSubmission.tripFormData || {}),
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  </details>
                </div>

                {/* Basic Information - Secondary section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    المعلومات الأساسية
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="font-semibold">اسم المعتمر:</span>
                      <p>
                        {selectedSubmission.tripFormData?.["اسم المعتمر"] ||
                          getCustomerName(selectedSubmission)}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">رقم الجوال:</span>
                      <p>
                        {selectedSubmission.tripFormData?.["رقم الجوال"] ||
                          selectedSubmission.tripFormData?.["رقم الهاتف"] ||
                          formatPhoneNumber(getPhoneNumber(selectedSubmission))}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">
                        تاريخ السفر المطلوب:
                      </span>
                      <p>
                        {selectedSubmission.tripFormData?.[
                          "تاريخ السفر المطلوب"
                        ] || "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">عدد البالغين:</span>
                      <p>
                        {selectedSubmission.tripFormData?.["عدد البالغين"] ||
                          "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">عدد الاطفال:</span>
                      <p>
                        {selectedSubmission.tripFormData?.["عدد الاطفال"] ||
                          "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">عدد الرضع:</span>
                      <p>
                        {selectedSubmission.tripFormData?.["عدد الرضع"] ||
                          "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">مدة الفترة المدنية:</span>
                      <p>
                        {selectedSubmission.tripFormData?.[
                          "مدة الفترة المدنية"
                        ] || "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">مدة الفترة المكية:</span>
                      <p>
                        {selectedSubmission.tripFormData?.[
                          "مدة الفترة المكية"
                        ] ||
                          selectedSubmission.tripFormData?.[
                            "مدة الفترة المكيه"
                          ] ||
                          selectedSubmission.tripFormData?.["الفترة المكية"] ||
                          "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">مدة البرنامج:</span>
                      <p>
                        {selectedSubmission.tripFormData?.["مدة البرنامج"] ||
                          selectedSubmission.tripFormData?.[
                            "الفترة البرنامج"
                          ] ||
                          "غير محدد"}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">نوع الباقة:</span>
                      <p>{selectedSubmission.tripCategory || "عمرة مرنة"}</p>
                    </div>
                    <div>
                      <span className="font-semibold">حالة الطلب:</span>
                      <p
                        className={`inline-block px-2 py-1 rounded text-sm font-medium ${
                          statusOptions.find(
                            (s) =>
                              s.value ===
                              (selectedSubmission.status || "pending")
                          )?.color
                        }`}
                      >
                        {
                          statusOptions.find(
                            (s) =>
                              s.value ===
                              (selectedSubmission.status || "pending")
                          )?.label
                        }
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold">تاريخ التقديم:</span>
                      <p>
                        {selectedSubmission.createdAt
                          ? new Date(
                              selectedSubmission.createdAt
                            ).toLocaleString("ar-EG-u-ca-gregory")
                          : "غير محدد"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Services and Hotels */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                    الخدمات والفنادق
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <span className="font-semibold">الخدمات المطلوبة:</span>
                      <div className="mt-2">
                        {renderCheckboxData(
                          selectedSubmission.tripFormData,
                          "إختر الخدمات المطلوبة"
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold">الفنادق المطلوبة:</span>
                      <div className="mt-2">
                        {renderCheckboxData(
                          selectedSubmission.tripFormData,
                          "إختر الفنادق المطلوبة"
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold">الملاحظات:</span>
                      <p className="mt-2 text-gray-700">
                        {findNotesField(selectedSubmission.tripFormData) ||
                          "لا توجد ملاحظات"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Custom Form Data */}
              {selectedSubmission.customFormData &&
                Object.keys(selectedSubmission.customFormData).length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                      البيانات الإضافية
                    </h3>
                    <div className="max-h-96 overflow-y-auto">
                      {renderFormDataTable(selectedSubmission.customFormData)}
                    </div>
                  </div>
                )}

              {/* Images */}
              {selectedSubmission.tripImages &&
                Object.keys(selectedSubmission.tripImages).length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                      الصور المرفقة
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {Object.entries(selectedSubmission.tripImages).map(
                        ([key, imageUrl]) => (
                          <div key={key} className="text-center">
                            <img
                              src={imageUrl}
                              alt={key}
                              className="w-full h-32 object-cover rounded-lg mb-2 cursor-pointer"
                              onClick={() => window.open(imageUrl, "_blank")}
                            />
                            <p className="text-sm text-gray-600">{key}</p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminUmrahFormSubmissions;
