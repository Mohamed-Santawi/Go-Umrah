import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { useAuth } from "../context/AuthContext";
import FormPreview from "../components/FormPreview";
import { FaEye, FaArrowLeft } from "react-icons/fa";

const AdminFieldValuesDemo = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("trip");
  const [showForm, setShowForm] = useState(false);

  const categories = [
    { value: "trip", label: "رحلات العمرة", icon: "🛫" },
    { value: "hotel", label: "الفنادق", icon: "🏨" },
    { value: "store", label: "المتجر", icon: "🛍️" },
    { value: "attraction", label: "المزارات", icon: "🗺️" },
    { value: "transportation", label: "المواصلات", icon: "🚌" },
    { value: "flight", label: "الطيران", icon: "✈️" },
    { value: "visa", label: "التأشيرات", icon: "📋" },
  ];

  if (!currentUser || currentUser.email !== "taw3iaaa@gmail.com") {
    navigate("/admin/login");
    return null;
  }

  const handleFormSubmit = (values) => {
    console.log("Form submitted with values:", values);
    alert("تم إرسال النموذج بنجاح! هذه مجرد معاينة - النموذج الحقيقي سيعمل في الصفحة الفعلية.");
  };

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => {
                console.log(
                  "Button clicked - navigating to /admin/field-values"
                );
                alert("Button clicked! Navigating...");
                window.location.href = "/admin/field-values";
              }}
              className="flex items-center gap-2 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
            >
              <FaArrowLeft /> العودة إلى إدارة القيم
            </button>
            <button
              onClick={() => {
                console.log("Alternative button clicked");
                window.location.href = "/admin/field-values";
              }}
              className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors cursor-pointer"
            >
              العودة (بديل)
            </button>
            <a
              href="/admin/field-values"
              className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
            >
              العودة (رابط مباشر)
            </a>
          </div>
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
            تجربة عرض قيم حقول المدير
          </h1>
          <p className="text-gray-600">
            شاهد كيف تظهر قيم حقول المدير في النماذج المخصصة
          </p>
        </div>

        {/* Category Selector */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-4">
            اختيار الفئة لعرض النموذج
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {categories.map((category) => (
              <button
                key={category.value}
                onClick={() => setSelectedCategory(category.value)}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  selectedCategory === category.value
                    ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,25%)] text-white"
                    : "border-gray-200 hover:border-[hsl(173,100%,25%)] hover:bg-gray-50"
                }`}
              >
                <div className="text-2xl mb-2">{category.icon}</div>
                <div className="text-sm font-semibold">{category.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-lg p-6 mb-6 border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-800 mb-3">
            كيفية عمل النظام:
          </h3>
          <div className="space-y-2 text-blue-700">
            <div className="flex items-start gap-2">
              <span className="font-bold">1.</span>
              <span>اذهب إلى "قيم حقول المدير" وأضف قيم للفئة المختارة</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold">2.</span>
              <span>اضغط "عرض النموذج" لرؤية كيف تظهر القيم في النموذج</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold">3.</span>
              <span>القيم ستظهر في قسم "القيم المخصصة من المدير"</span>
            </div>
          </div>
        </div>

        {/* Show Form Button */}
        <div className="text-center mb-6">
          <button
            onClick={() => setShowForm(true)}
            className="bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center gap-2 mx-auto"
          >
            <FaEye /> عرض النموذج -{" "}
            {categories.find((c) => c.value === selectedCategory)?.label}
          </button>
        </div>

        {/* Form Display */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)]">
                نموذج{" "}
                {categories.find((c) => c.value === selectedCategory)?.label}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <FormPreview
              category={selectedCategory}
              onSubmit={handleFormSubmit}
              submitText="إرسال النموذج"
            />
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminFieldValuesDemo;
