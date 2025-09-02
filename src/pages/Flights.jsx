import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Footer from "../components/Footer";
import Header from "../components/Header";
import FlightSearchForm from "../components/FlightSearchForm";
import { saveFlightSearch } from "../services/flightApi";
import {
  FaPlane,
  FaCalendarAlt,
  FaUser,
  FaMapMarkerAlt,
  FaInfoCircle,
  FaCheckCircle,
} from "react-icons/fa";

const Flights = () => {
  const { currentUser: user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleFlightSearch = async (searchData) => {
    if (!user) {
      navigate("/login");
      return;
    }

    setIsSubmitting(true);
    try {
      await saveFlightSearch(searchData, user);
      setShowSuccess(true);
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 3000);
    } catch (error) {
      console.error("Error saving flight search:", error);
      alert("حدث خطأ أثناء إرسال النموذج. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />

      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
        <div className="container mx-auto px-4">
          {/* Hero Section */}
          <div className="text-center mb-12 mt-20">
            <h1 className="text-4xl md:text-5xl font-bold text-[hsl(173,100%,20%)] mb-4">
              احجز رحلتك بأسعار مميزة
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              املأ النموذج أدناه وسنقوم بالتواصل معك لتأكيد الحجز
            </p>
          </div>

          {/* Success Message */}
          {showSuccess && (
            <div className="max-w-6xl mx-auto mb-8">
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg flex items-center space-x-2 rtl:space-x-reverse">
                <FaCheckCircle className="text-green-600" />
                <span>تم إرسال النموذج بنجاح! سنقوم بالتواصل معك قريباً.</span>
              </div>
            </div>
          )}

          {/* Flight Search Form */}
          <FlightSearchForm onSearch={handleFlightSearch} />

          {/* Loading State */}
          {isSubmitting && (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <p className="mt-4 text-gray-600">جاري إرسال النموذج...</p>
            </div>
          )}

          {/* Features Section */}
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-gray-800 mb-12 text-center">
              لماذا تختار خدمات الطيران لدينا؟
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FaPlane className="text-2xl text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  أفضل الأسعار
                </h3>
                <p className="text-gray-600">
                  نضمن لك أفضل الأسعار مع عروض حصرية وخصومات مميزة
                </p>
              </div>

              <div className="text-center">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FaCalendarAlt className="text-2xl text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  حجز مرن
                </h3>
                <p className="text-gray-600">
                  احجز رحلتك بسهولة مع إمكانية التعديل والإلغاء
                </p>
              </div>

              <div className="text-center">
                <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FaUser className="text-2xl text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  خدمة عملاء متميزة
                </h3>
                <p className="text-gray-600">
                  فريق دعم متخصص متاح على مدار الساعة لمساعدتك
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
};

export default Flights;
