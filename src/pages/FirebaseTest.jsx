import React, { useState } from "react";
import { testFirebaseConnection } from "../utils/testAPI";
import AdminLayout from "../components/AdminLayout";

const FirebaseTest = () => {
  const [testResults, setTestResults] = useState(null);
  const [isRunning, setIsRunning] = useState(false);

  const runTest = async () => {
    setIsRunning(true);
    setTestResults(null);

    try {
      const results = await testFirebaseConnection();
      setTestResults(results);
    } catch (error) {
      setTestResults({ success: false, error: error.message });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-6">
            اختبار اتصال Firebase/Firestore
          </h1>

          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">حالة الاتصال</h2>

            <button
              onClick={runTest}
              disabled={isRunning}
              className="bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50"
            >
              {isRunning ? "جاري الاختبار..." : "تشغيل اختبار الاتصال"}
            </button>

            {testResults && (
              <div
                className={`mt-4 p-4 rounded-lg ${
                  testResults.success
                    ? "bg-green-50 border border-green-200"
                    : "bg-red-50 border border-red-200"
                }`}
              >
                <h3
                  className={`font-semibold mb-2 ${
                    testResults.success ? "text-green-800" : "text-red-800"
                  }`}
                >
                  {testResults.success ? "✅ نجح الاختبار" : "❌ فشل الاختبار"}
                </h3>
                <p
                  className={
                    testResults.success ? "text-green-700" : "text-red-700"
                  }
                >
                  {testResults.message || testResults.error}
                </p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">تعليمات الاختبار</h2>
            <div className="space-y-3 text-gray-700">
              <p>• يختبر هذا الصفحة اتصال Firebase/Firestore</p>
              <p>• يتحقق من إمكانية القراءة والكتابة والحذف</p>
              <p>• يختبر المجموعات المستخدمة في التطبيق</p>
              <p>
                • يمكنك أيضاً فتح Console وتشغيل:{" "}
                <code className="bg-gray-100 px-2 py-1 rounded">
                  testFirebase()
                </code>
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default FirebaseTest;
