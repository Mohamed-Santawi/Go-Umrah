import React, { useState } from "react";
import DynamicForm from "./DynamicForm";

const StoreOrderForm = ({ product, quantity, onOrderSubmit }) => {
  const [customFormValues, setCustomFormValues] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Prepare order data
      const orderData = {
        product,
        quantity,
        customFormData: customFormValues,
        totalPrice: (product.price || 0) * quantity,
      };

      await onOrderSubmit(orderData);
    } catch (error) {
      console.error("Error submitting store order:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-xl font-bold text-[hsl(173,100%,25%)] mb-4">
        طلب منتج: {product.name}
      </h3>

      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">تفاصيل المنتج:</h4>
        <div className="text-sm text-gray-600 space-y-1">
          <div>الكمية: {quantity}</div>
          <div>السعر: {product.price} ر.س</div>
          <div>السعر الإجمالي: {(product.price || 0) * quantity} ر.س</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Custom form fields for store orders */}
        <DynamicForm
          category="store"
          values={customFormValues}
          onChange={setCustomFormValues}
          showSubmitButton={false}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-3 rounded-md font-semibold text-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50"
        >
          {loading ? "جاري الطلب..." : "تأكيد الطلب"}
        </button>
      </form>
    </div>
  );
};

export default StoreOrderForm;
