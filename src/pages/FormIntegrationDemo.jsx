import React, { useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import TripBookingForm from "../components/TripBookingForm";
import HotelBookingForm from "../components/HotelBookingForm";
import AttractionBookingForm from "../components/AttractionBookingForm";
import TransportationBookingForm from "../components/TransportationBookingForm";
import StoreOrderForm from "../components/StoreOrderForm";
import FlightBookingForm from "../components/FlightBookingForm";
import AdminOrderForm from "../components/AdminOrderForm";

const FormIntegrationDemo = () => {
  const [activeForm, setActiveForm] = useState("trip");
  const [showAdminForm, setShowAdminForm] = useState(false);

  // Sample data for demonstration
  const sampleData = {
    trip: {
      id: "trip-1",
      name: "باقة العمرة المميزة",
      price: 1500,
      description: "باقة شاملة للعمرة",
    },
    hotel: {
      id: "hotel-1",
      name: "فندق مكة المكرمة",
      price: 500,
      description: "فندق فاخر في مكة",
    },
    attraction: {
      id: "attraction-1",
      name: "جولة المدينة المنورة",
      price: 200,
      duration: "4 ساعات",
      tripDate: "2024-01-15",
      tripTime: "09:00",
    },
    transportation: {
      id: "transport-1",
      name: "خدمة النقل VIP",
      price: 150,
      type: "سيارة خاصة",
      description: "نقل مريح بين المشاعر",
    },
    store: {
      id: "product-1",
      name: "مصحف فاخر",
      price: 100,
      description: "مصحف مطبوع بجودة عالية",
    },
    flight: {
      from: "جدة",
      to: "الرياض",
      tripType: "roundTrip",
      departureDate: "2024-01-20",
      returnDate: "2024-01-25",
      passengers: { adults: 2, children: 1 },
      totalPrice: 800,
    },
  };

  const handleBookingSubmit = (data) => {
    console.log("Booking submitted:", data);
    alert("تم إرسال الطلب بنجاح!");
  };

  const handleAdminSave = (data) => {
    console.log("Admin data saved:", data);
    alert("تم حفظ بيانات المدير بنجاح!");
    setShowAdminForm(false);
  };

  const renderForm = () => {
    switch (activeForm) {
      case "trip":
        return (
          <TripBookingForm
            open={true}
            onClose={() => {}}
            product={sampleData.trip}
            onSubmit={handleBookingSubmit}
          />
        );
      case "hotel":
        return (
          <HotelBookingForm
            hotel={sampleData.hotel}
            nights={3}
            checkIn="2024-01-15"
            checkOut="2024-01-18"
            roomCounts={{ double: 1 }}
            selectedOptions={[]}
            onBookingSubmit={handleBookingSubmit}
          />
        );
      case "attraction":
        return (
          <AttractionBookingForm
            attraction={sampleData.attraction}
            selectedOptions={[]}
            onBookingSubmit={handleBookingSubmit}
          />
        );
      case "transportation":
        return (
          <TransportationBookingForm
            transportation={sampleData.transportation}
            selectedOptions={[]}
            onBookingSubmit={handleBookingSubmit}
          />
        );
      case "store":
        return (
          <StoreOrderForm
            product={sampleData.store}
            quantity={2}
            onOrderSubmit={handleBookingSubmit}
          />
        );
      case "flight":
        return (
          <FlightBookingForm
            flightData={sampleData.flight}
            onBookingSubmit={handleBookingSubmit}
          />
        );
      default:
        return <div>اختر نوع النموذج</div>;
    }
  };

  return (
    <>
      <Header />
      <main className="bg-gray-50 py-20 px-4 min-h-[60vh] mt-16">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-[hsl(173,100%,25%)] mb-4">
              تجربة النماذج المخصصة
            </h1>
            <p className="text-lg text-gray-600">
              اختبر النماذج المخصصة لكل فئة من الفئات المختلفة
            </p>
          </div>

          {/* Form Type Selector */}
          <div className="flex justify-center mb-8">
            <div className="bg-white rounded-lg shadow-lg p-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "trip", label: "رحلات العمرة", color: "bg-blue-500" },
                  { key: "hotel", label: "الفنادق", color: "bg-green-500" },
                  {
                    key: "attraction",
                    label: "المزارات",
                    color: "bg-purple-500",
                  },
                  {
                    key: "transportation",
                    label: "المواصلات",
                    color: "bg-orange-500",
                  },
                  { key: "store", label: "المتجر", color: "bg-red-500" },
                  { key: "flight", label: "الطيران", color: "bg-indigo-500" },
                ].map((form) => (
                  <button
                    key={form.key}
                    onClick={() => setActiveForm(form.key)}
                    className={`px-4 py-2 rounded-lg text-white font-semibold transition-colors ${
                      activeForm === form.key
                        ? form.color
                        : "bg-gray-400 hover:bg-gray-500"
                    }`}
                  >
                    {form.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Form Display */}
          <div className="max-w-2xl mx-auto">{renderForm()}</div>

          {/* Admin Form Button */}
          <div className="text-center mt-8">
            <button
              onClick={() => setShowAdminForm(true)}
              className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors font-semibold"
            >
              عرض حقول المدير
            </button>
          </div>

          {/* Admin Form Modal */}
          {showAdminForm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <AdminOrderForm
                  category={activeForm}
                  orderData={sampleData[activeForm]}
                  onSave={handleAdminSave}
                  onCancel={() => setShowAdminForm(false)}
                />
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-12 bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-4">
              كيفية الاستخدام:
            </h2>
            <div className="space-y-4 text-gray-700">
              <div>
                <h3 className="font-semibold text-lg">
                  1. إعداد الحقول المخصصة:
                </h3>
                <p>اذهب إلى لوحة التحكم → اختر الفئة → "تخصيص حقول النماذج"</p>
              </div>
              <div>
                <h3 className="font-semibold text-lg">2. إضافة الحقول:</h3>
                <p>اضغط "إضافة حقل جديد" واختر نوع الحقل المطلوب</p>
              </div>
              <div>
                <h3 className="font-semibold text-lg">3. تخصيص الحقول:</h3>
                <p>أضف العنوان، النص التوضيحي، والخيارات إذا لزم الأمر</p>
              </div>
              <div>
                <h3 className="font-semibold text-lg">4. حفظ التغييرات:</h3>
                <p>اضغط "حفظ التغييرات" لتطبيق الحقول على النماذج</p>
              </div>
              <div>
                <h3 className="font-semibold text-lg">5. اختبار النموذج:</h3>
                <p>ستظهر الحقول المخصصة تلقائياً في النماذج المطابقة</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default FormIntegrationDemo;
