// SMS Service using Twilio (or replace with your preferred SMS provider)
// For Saudi Arabia, you might want to use: Unifonic, Mobily, STC, or Zain SMS gateways

require("dotenv").config();

/**
 * Send SMS using Twilio
 * @param {string} phoneNumber - Recipient phone number (with country code)
 * @param {string} message - SMS message content
 * @returns {Promise<Object>} - Result object with success status
 */
const sendSMS = async (phoneNumber, message) => {
  try {
    // Option 1: Using Twilio (most common, works internationally)
    // Uncomment and configure if using Twilio
    /*
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !twilioPhone) {
      throw new Error("Twilio credentials not configured");
    }

    const twilio = require("twilio")(accountSid, authToken);

    // Format phone number (ensure it starts with +)
    const formattedPhone = phoneNumber.startsWith("+")
      ? phoneNumber
      : `+${phoneNumber.replace(/^0+/, "")}`;

    const result = await twilio.messages.create({
      body: message,
      from: twilioPhone,
      to: formattedPhone,
    });

    return {
      success: true,
      messageId: result.sid,
      status: result.status,
    };
    */

    // Option 2: Using Unifonic (popular in MENA region, including Saudi Arabia)
    // Uncomment and configure if using Unifonic
    /*
    const unifonicAppSid = process.env.UNIFONIC_APP_SID;
    const unifonicSenderId = process.env.UNIFONIC_SENDER_ID;

    if (!unifonicAppSid || !unifonicSenderId) {
      throw new Error("Unifonic credentials not configured");
    }

    const axios = require("axios");
    const formattedPhone = phoneNumber.replace(/[^0-9]/g, "");

    const response = await axios.post(
      "https://api.unifonic.com/rest/Messages/Send",
      null,
      {
        params: {
          AppSid: unifonicAppSid,
          SenderID: unifonicSenderId,
          Recipient: formattedPhone,
          Body: message,
        },
      }
    );

    return {
      success: response.data.success === "true",
      messageId: response.data.MessageID,
      status: response.data.MessageStatus,
    };
    */

    // Option 3: Using a simple HTTP SMS Gateway API
    // Replace with your SMS provider's API
    /*
    const axios = require("axios");
    const smsApiKey = process.env.SMS_API_KEY;
    const smsApiUrl = process.env.SMS_API_URL;

    const response = await axios.post(smsApiUrl, {
      api_key: smsApiKey,
      to: phoneNumber,
      message: message,
    });

    return {
      success: response.data.status === "success",
      messageId: response.data.id,
    };
    */

    // For now, return a mock success (replace with actual implementation)
    console.log(`[SMS Mock] Sending SMS to ${phoneNumber}: ${message}`);
    return {
      success: true,
      messageId: `mock_${Date.now()}`,
      status: "sent",
    };
  } catch (error) {
    console.error("SMS sending error:", error);
    throw new Error(`Failed to send SMS: ${error.message}`);
  }
};

module.exports = { sendSMS };

