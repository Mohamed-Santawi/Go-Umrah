import React, { useState } from "react";
import DynamicForm from "./DynamicForm";

const AttractionBookingForm = ({
  attraction,
  selectedOptions,
  onBookingSubmit,
}) => {
  const [customFormValues, setCustomFormValues] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Prepare booking data
      const bookingData = {
        attraction,
        selectedOptions,
        customFormData: customFormValues,
        totalPrice:
          attraction.price +
          (selectedOptions?.reduce((sum, opt) => sum + (opt.price || 0), 0) ||
            0),
      };

      await onBookingSubmit(bookingData);
    } catch (error) {
      console.error("Error submitting attraction booking:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-xl font-bold text-[hsl(173,100%,25%)] mb-4">
        حجز جولة: {attraction.name}
      </h3>

      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">تفاصيل الجولة:</h4>
        <div className="text-sm text-gray-600 space-y-1">
          <div>المدة: {attraction.duration}</div>
          <div>السعر: {attraction.price} ر.س</div>
          {attraction.tripDate && (
            <div>تاريخ الجولة: {attraction.tripDate}</div>
          )}
          {attraction.tripTime && <div>وقت الجولة: {attraction.tripTime}</div>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Custom form fields for attraction bookings */}
        <DynamicForm
          category="attraction"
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

export default AttractionBookingForm;
