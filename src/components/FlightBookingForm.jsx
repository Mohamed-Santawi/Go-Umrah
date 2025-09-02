import React, { useState } from "react";
import DynamicForm from "./DynamicForm";

const FlightBookingForm = ({ flightData, onBookingSubmit }) => {
  const [customFormValues, setCustomFormValues] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Prepare booking data
      const bookingData = {
        flightData,
        customFormData: customFormValues,
        totalPrice: flightData.totalPrice || 0,
      };

      await onBookingSubmit(bookingData);
    } catch (error) {
      console.error("Error submitting flight booking:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-xl font-bold text-[hsl(173,100%,25%)] mb-4">
        حجز رحلة طيران
      </h3>

      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">تفاصيل الرحلة:</h4>
        <div className="text-sm text-gray-600 space-y-1">
          <div>من: {flightData.from}</div>
          <div>إلى: {flightData.to}</div>
          <div>
            نوع الرحلة:{" "}
            {flightData.tripType === "roundTrip" ? "ذهاب وعودة" : "ذهاب فقط"}
          </div>
          <div>تاريخ المغادرة: {flightData.departureDate}</div>
          {flightData.returnDate && (
            <div>تاريخ العودة: {flightData.returnDate}</div>
          )}
          <div>
            عدد المسافرين: {flightData.passengers?.adults || 0} بالغين,{" "}
            {flightData.passengers?.children || 0} أطفال
          </div>
          <div>السعر الإجمالي: {flightData.totalPrice} ر.س</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Custom form fields for flight bookings */}
        <DynamicForm
          category="flight"
          values={customFormValues}
          onChange={setCustomFormValues}
          showSubmitButton={false}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-3 rounded-md font-semibold text-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50"
        >
          {loading ? "جاري الحجز..." : "تأكيد الحجز"}
        </button>
      </form>
    </div>
  );
};

export default FlightBookingForm;
