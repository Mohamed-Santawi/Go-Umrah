require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createIntention } = require("./paymob");
const { sendSMS } = require("./smsService");
const { sendEmail, generateAbandonedCartEmail } = require("./emailService");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/api/paymob/create-intention", async (req, res) => {
  try {
    const { amount, currency, orderId, customerName, customerEmail, customerPhone } = req.body;
    const result = await createIntention({ amount, currency, orderId, customerName, customerEmail, customerPhone });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to create payment intention", details: err.response?.data || err.message });
  }
});

// SMS sending endpoint
app.post("/api/sms/send", async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({
        error: "Missing required fields",
        details: "phoneNumber and message are required",
      });
    }

    const result = await sendSMS(phoneNumber, message);

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error("SMS API error:", err);
    res.status(500).json({
      error: "Failed to send SMS",
      details: err.message,
    });
  }
});

// Email sending endpoint
app.post("/api/email/send", async (req, res) => {
  try {
    const { to, subject, htmlBody, textBody } = req.body;

    if (!to || !subject || !htmlBody) {
      return res.status(400).json({
        error: "Missing required fields",
        details: "to, subject, and htmlBody are required",
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return res.status(400).json({
        error: "Invalid email address",
        details: "Please provide a valid email address",
      });
    }

    const result = await sendEmail(to, subject, htmlBody, textBody);

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error("Email API error:", err);
    res.status(500).json({
      error: "Failed to send email",
      details: err.message,
    });
  }
});

// Abandoned cart email endpoint
app.post("/api/email/abandoned-cart", async (req, res) => {
  try {
    const { to, customerName, productCount, totalPrice, paymentLink } = req.body;

    if (!to || !customerName || !paymentLink) {
      return res.status(400).json({
        error: "Missing required fields",
        details: "to, customerName, and paymentLink are required",
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return res.status(400).json({
        error: "Invalid email address",
        details: "Please provide a valid email address",
      });
    }

    const subject = "تذكير: سلة تسوق غير مكتملة - جو عمرة";
    const htmlBody = generateAbandonedCartEmail(
      customerName,
      productCount || 1,
      totalPrice || 0,
      paymentLink
    );

    const result = await sendEmail(to, subject, htmlBody);

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error("Abandoned cart email API error:", err);
    res.status(500).json({
      error: "Failed to send abandoned cart email",
      details: err.message,
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});