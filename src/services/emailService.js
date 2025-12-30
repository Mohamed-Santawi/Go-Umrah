// Email Service - Frontend API client
import axios from "axios";

// Get backend API URL from environment or use default
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

/**
 * Send email to a customer
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} htmlBody - Email HTML body
 * @param {string} textBody - Email plain text body (optional)
 * @returns {Promise<Object>} - Result object
 */
export const sendEmail = async (to, subject, htmlBody, textBody = null) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/email/send`, {
      to,
      subject,
      htmlBody,
      textBody,
    });

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error("Email sending error:", error);
    throw new Error(
      error.response?.data?.error || "Failed to send email. Please try again."
    );
  }
};

/**
 * Send abandoned cart reminder email
 * @param {string} to - Recipient email address
 * @param {string} customerName - Customer name
 * @param {number} productCount - Number of products
 * @param {number} totalPrice - Total price
 * @param {string} paymentLink - Payment completion link
 * @returns {Promise<Object>} - Result object
 */
export const sendAbandonedCartEmail = async (
  to,
  customerName,
  productCount,
  totalPrice,
  paymentLink
) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/api/email/abandoned-cart`,
      {
        to,
        customerName,
        productCount,
        totalPrice,
        paymentLink,
      }
    );

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error("Abandoned cart email sending error:", error);
    throw new Error(
      error.response?.data?.error ||
        "Failed to send abandoned cart email. Please try again."
    );
  }
};































