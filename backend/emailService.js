const nodemailer = require("nodemailer");

/**
 * Send email using Gmail SMTP
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} htmlBody - Email HTML body
 * @param {string} textBody - Email plain text body (optional)
 * @returns {Promise<Object>} - Result object
 */
const sendEmail = async (to, subject, htmlBody, textBody = null) => {
  try {
    // Gmail SMTP configuration
    const gmailUser = process.env.GMAIL_USER || "taw3iaaa@gmail.com";
    const gmailPassword = process.env.GMAIL_APP_PASSWORD;

    if (!gmailPassword) {
      throw new Error(
        "Gmail App Password is not configured. Please set GMAIL_APP_PASSWORD in your .env file."
      );
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPassword,
      },
    });

    // Email options
    const mailOptions = {
      from: `"جو عمرة - Go Umrah" <${gmailUser}>`,
      to: to,
      subject: subject,
      html: htmlBody,
      text: textBody || htmlBody.replace(/<[^>]*>/g, ""), // Plain text version
      replyTo: gmailUser,
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId,
      response: info.response,
    };
  } catch (error) {
    console.error("Error sending email:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

/**
 * Generate HTML email body for abandoned cart reminder
 * @param {string} customerName - Customer name
 * @param {number} productCount - Number of products
 * @param {number} totalPrice - Total price
 * @param {string} paymentLink - Payment completion link
 * @returns {string} - HTML email body
 */
const generateAbandonedCartEmail = (
  customerName,
  productCount,
  totalPrice,
  paymentLink
) => {
  return `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: Arial, sans-serif;
          direction: rtl;
          background-color: #f4f4f4;
          margin: 0;
          padding: 20px;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          overflow: hidden;
        }
        .header {
          background: linear-gradient(135deg, #1e5653 0%, #2d7a77 100%);
          color: #ffffff;
          padding: 30px;
          text-align: center;
        }
        .header h1 {
          margin: 0;
          font-size: 24px;
        }
        .content {
          padding: 30px;
          color: #333333;
          line-height: 1.8;
        }
        .greeting {
          font-size: 18px;
          font-weight: bold;
          color: #1e5653;
          margin-bottom: 20px;
        }
        .message {
          margin-bottom: 20px;
          color: #555555;
        }
        .details {
          background-color: #f9f9f9;
          border-right: 4px solid #1e5653;
          padding: 15px;
          margin: 20px 0;
          border-radius: 4px;
        }
        .details p {
          margin: 8px 0;
          color: #333333;
        }
        .details strong {
          color: #1e5653;
        }
        .button-container {
          text-align: center;
          margin: 30px 0;
        }
        .button {
          display: inline-block;
          background-color: #1e5653;
          color: #ffffff;
          padding: 15px 30px;
          text-decoration: none;
          border-radius: 5px;
          font-weight: bold;
          font-size: 16px;
        }
        .button:hover {
          background-color: #2d7a77;
        }
        .footer {
          background-color: #f0f0f0;
          padding: 20px;
          text-align: center;
          color: #777777;
          font-size: 14px;
        }
        .footer p {
          margin: 5px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>جو عمرة - Go Umrah</h1>
        </div>
        <div class="content">
          <div class="greeting">مرحباً ${customerName}،</div>
          <div class="message">
            نود أن نذكرك بأن لديك سلة تسوق غير مكتملة في منصة جو عمرة.
          </div>
          <div class="details">
            <p><strong>عدد المنتجات:</strong> ${productCount}</p>
            <p><strong>المبلغ الإجمالي:</strong> ${totalPrice} ريال سعودي</p>
          </div>
          <div class="message">
            نرجو إكمال عملية الشراء لتأكيد طلبك.
          </div>
          <div class="button-container">
            <a href="${paymentLink}" class="button">إكمال عملية الشراء</a>
          </div>
        </div>
        <div class="footer">
          <p>شكراً لثقتك بنا.</p>
          <p>جو عمرة - Go Umrah</p>
          <p style="margin-top: 15px; font-size: 12px; color: #999999;">
            من: taw3iaaa@gmail.com
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
};

module.exports = {
  sendEmail,
  generateAbandonedCartEmail,
};
































