const formData = require('form-data');
const Mailgun = require('mailgun.js');

const generateEmailBody = (formData, translations) => {
  const t = (key) => translations[key] || key;

  const styles = {
    body: 'direction: rtl; font-family: Arial, sans-serif; background-color: #f4f4f4; color: #333; line-height: 1.6; padding: 20px;',
    container: 'max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 0 15px rgba(0,0,0,0.1); overflow: hidden;',
    header: 'background-color: #d4aa7d; color: #1e5653; padding: 20px; text-align: center; font-size: 24px; font-weight: bold;',
    content: 'padding: 30px;',
    section: 'margin-bottom: 25px;',
    sectionTitle: 'font-size: 18px; font-weight: bold; color: #1e5653; border-bottom: 2px solid #d4aa7d; padding-bottom: 5px; margin-bottom: 15px;',
    field: 'margin-bottom: 10px;',
    label: 'font-weight: bold; color: #555;',
    value: 'margin-right: 8px; color: #333;',
    list: 'list-style-type: none; padding-left: 0;',
    listItem: 'background-color: #f9f9f9; border: 1px solid #eee; padding: 8px; border-radius: 4px; margin-bottom: 5px;',
    footer: 'background-color: #f0f0f0; text-align: center; padding: 15px; font-size: 12px; color: #777;',
  };

  const socialLinks = [
    { key: 'facebook', value: formData.facebook },
    { key: 'twitter', value: formData.twitter },
    { key: 'instagram', value: formData.instagram },
    { key: 'whatsapp', value: formData.whatsapp },
  ].filter(link => link.value).map(link => `<li><b>${t(link.key)}:</b> <a href="${link.value}">${link.value}</a></li>`).join('');

  return `
    <div style="${styles.body}">
      <div style="${styles.container}">
        <div style="${styles.header}">
          ${t('emailHeader')} (${formData.requestId})
        </div>
        <div style="${styles.content}">
          <div style="${styles.section}">
            <h2 style="${styles.sectionTitle}">${t('companyInfo')}</h2>
            <p style="${styles.field}"><span style="${styles.label}">${t('country')}:</span> <span style="${styles.value}">${formData.country}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('companyName')}:</span> <span style="${styles.value}">${formData.companyName}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('shortName')}:</span> <span style="${styles.value}">${formData.shortName || 'N/A'}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('commercialNumber')}:</span> <span style="${styles.value}">${formData.commercialNumber}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('licenseNumber')}:</span> <span style="${styles.value}">${formData.licenseNumber}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('licenseExpiry')}:</span> <span style="${styles.value}">${formData.licenseExpiry}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('headquarters')}:</span> <span style="${styles.value}">${formData.headquarters}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('branches')}:</span> <span style="${styles.value}">${formData.branches.length > 0 ? formData.branches.join(', ') : 'N/A'}</span></p>
          </div>
          <div style="${styles.section}">
            <h2 style="${styles.sectionTitle}">${t('contactInfo')}</h2>
            <p style="${styles.field}"><span style="${styles.label}">${t('primaryContactName')}:</span> <span style="${styles.value}">${formData.contactPerson}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('primaryContactPosition')}:</span> <span style="${styles.value}">${formData.jobTitle}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('primaryContactPhone')}:</span> <span style="${styles.value}">${formData.contactPhone}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('primaryContactEmail')}:</span> <span style="${styles.value}">${formData.officialEmail}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('website')}:</span> <span style="${styles.value}">${formData.website || 'N/A'}</span></p>
            ${formData.showSecondaryContact ? `
              <hr style="border-top: 1px dashed #ccc; margin: 15px 0;">
              <p style="${styles.field}"><span style="${styles.label}">${t('secondaryContactName')}:</span> <span style="${styles.value}">${formData.contactPerson2}</span></p>
              <p style="${styles.field}"><span style="${styles.label}">${t('secondaryContactPosition')}:</span> <span style="${styles.value}">${formData.jobTitle2}</span></p>
              <p style="${styles.field}"><span style="${styles.label}">${t('secondaryContactPhone')}:</span> <span style="${styles.value}">${formData.contactPhone2}</span></p>
              <p style="${styles.field}"><span style="${styles.label}">${t('secondaryContactEmail')}:</span> <span style="${styles.value}">${formData.officialEmail2}</span></p>
            ` : ''}
          </div>
          <div style="${styles.section}">
            <h2 style="${styles.sectionTitle}">${t('socialMedia')}</h2>
            <ul style="${styles.list}">${socialLinks}</ul>
          </div>
          <div style="${styles.section}">
            <h2 style="${styles.sectionTitle}">${t('adDetails')}</h2>
            <p style="${styles.field}"><span style="${styles.label}">${t('serviceType')}:</span> <span style="${styles.value}">${Object.keys(formData.services).filter(k => formData.services[k]).map(k => t(k)).join(', ')}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('campaignDuration')}:</span> <span style="${styles.value}">${t(formData.campaignDuration)}</span></p>
            <p style="${styles.field}"><span style="${styles.label}">${t('adObjective')}:</span> <span style="${styles.value}">${formData.adObjective}</span></p>
          </div>
        </div>
        <div style="${styles.footer}">
          ${t('emailFooter')}
        </div>
      </div>
    </div>
  `;
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { formData, translations } = JSON.parse(event.body);
    const apiKey = process.env.MAILGUN_API_KEY;
    const domain = process.env.MAILGUN_DOMAIN;

    if (!apiKey || !domain) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Server configuration error: API key or domain is missing." })
      };
    }

    const mailgun = new Mailgun(formData);
    const mg = mailgun.client({ username: 'api', key: apiKey });

    const emailBody = generateEmailBody(formData, translations);

    const attachments = formData.attachments.map(file => ({
        filename: file.filename,
        data: Buffer.from(file.content, 'base64')
    }));

    const msg = {
      to: 'admin@go-umrah.com',
      from: `Go Umrah Platform <noreply@${domain}>`,
      subject: `طلب اعتماد إعلاني جديد: ${formData.companyName} - #${formData.requestId}`,
      html: emailBody,
      attachment: attachments,
    };

    await mg.messages.create(domain, msg);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Email sent successfully via Mailgun!' }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'An unexpected error occurred in the function.', details: error.message }),
    };
  }
};