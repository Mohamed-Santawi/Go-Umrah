// SMS Service - Frontend API client
import axios from "axios";

// Get backend API URL from environment or use default
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

/**
 * Send SMS to a customer
 * @param {string} phoneNumber - Customer phone number
 * @param {string} message - SMS message content
 * @returns {Promise<Object>} - Result object
 */
export const sendSMS = async (phoneNumber, message) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/sms/send`, {
      phoneNumber,
      message,
    });

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error("SMS sending error:", error);
    throw new Error(
      error.response?.data?.error || "Failed to send SMS. Please try again."
    );
  }
};

/**
 * Generate SMS message template for abandoned cart reminder
 * @param {Object} cart - Cart/booking data
 * @param {string} customMessage - Optional custom message from admin
 * @returns {string} - Formatted SMS message
 */
export const generateAbandonedCartSMS = (cart, customMessage = null) => {
  if (customMessage) {
    return customMessage;
  }

  // Default message template
  const customerName = cart.customerName || "عزيزي العميل";
  const totalPrice = cart.totalPrice || cart.basePrice || 0;
  const productCount = cart.selectedOptions?.length || 1;

  return `مرحباً ${customerName}،

نود أن نذكرك بأن لديك سلة تسوق غير مكتملة في منصة جو عمرة.

عدد المنتجات: ${productCount}
المبلغ الإجمالي: ${totalPrice} ريال سعودي

نرجو إكمال عملية الشراء لتأكيد طلبك.

شكراً لثقتك بنا.
جو عمرة - Go Umrah`;
};

