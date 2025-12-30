const nodemailer = require("nodemailer");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { requestData, status, translations } = JSON.parse(event.body);

    // Gmail SMTP configuration
    const gmailUser = process.env.GMAIL_USER;
    const gmailPassword = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPassword) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "Gmail configuration error - missing credentials",
        }),
      };
    }

    // Create transporter
    const transporter = nodemailer.createTransporter({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPassword,
      },
    });

    const statusText = status === "approved" ? "Approved" : "Rejected";
    const statusTextArabic = status === "approved" ? "موافق عليه" : "مرفوض";

    const emailBody = `
      <div style="direction: rtl; font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2c5530; margin: 0;">جو عمرة - Go Umrah</h1>
          </div>

          <h2 style="color: #2c5530; text-align: center; margin-bottom: 20px;">
            ${statusTextArabic} - طلب الإعلان رقم #${requestData.requestId}
          </h2>

          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            عزيزي/عزيزتي ${requestData.contactPerson}،
          </p>

          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            تم ${statusTextArabic.toLowerCase()} طلب الإعلان الخاص بشركتكم.
          </p>

          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #2c5530; margin-top: 0;">تفاصيل الطلب:</h3>
            <p style="margin: 5px 0;"><strong>اسم الشركة:</strong> ${
              requestData.companyName
            }</p>
            <p style="margin: 5px 0;"><strong>رقم الطلب:</strong> ${
              requestData.requestId
            }</p>
            <p style="margin: 5px 0;"><strong>الحالة:</strong> ${statusTextArabic}</p>
          </div>

          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            نشكركم على اهتمامكم بمنصة جو عمرة. ${
              status === "approved"
                ? "سيتم التواصل معكم قريباً لبدء الحملة الإعلانية."
                : "نأسف لعدم الموافقة على طلبكم في هذا الوقت."
            }
          </p>

          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              مع تحيات فريق جو عمرة<br>
              Go Umrah Platform Team
            </p>
          </div>
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"جو عمرة - Go Umrah" <${gmailUser}>`,
      to: requestData.officialEmail,
      subject: `${statusTextArabic} - طلب الإعلان رقم #${requestData.requestId}`,
      html: emailBody,
    };

    await transporter.sendMail(mailOptions);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Status notification email sent successfully via Gmail!",
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "An unexpected error occurred.",
        details: error.message,
      }),
    };
  }
};
