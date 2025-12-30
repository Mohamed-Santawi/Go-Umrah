import jsPDF from 'jspdf';
import 'jspdf-autotable';

// This function is async to handle potential async operations in the future (like font loading)
export const generateAdvertisingPdf = async (formData, t) => {
  const doc = new jsPDF();

  // We are not including a custom font file to ensure maximum compatibility.
  // jsPDF has built-in support for basic Arabic characters in its default 'helvetica' font.
  // For complex scripts, a proper font file would be needed, but this is a safer default.
  doc.setFont('helvetica');
  doc.setLanguage('ar');

  const drawHeader = () => {
    doc.setFontSize(20);
    doc.setTextColor('#1e5653'); // Dark Green
    doc.text(`طلب اعتماد إعلاني - ${formData.companyName}`, 105, 20, { align: 'center' });
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text(`تاريخ الإنشاء: ${new Date().toLocaleDateString()}`, 105, 28, { align: 'center' });
    doc.setLineWidth(0.5);
    doc.setDrawColor('#d4aa7d'); // Gold
    doc.line(20, 32, 190, 32);
  };
  
  const addSection = (title, data, startY) => {
    doc.autoTable({
      startY: startY,
      head: [[{ content: title, styles: { halign: 'center', fillColor: '#1e5653', textColor: '#ffffff' } }]],
      body: data,
      theme: 'grid',
      styles: { font: 'helvetica', halign: 'right' },
      headStyles: { fontStyle: 'bold' },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 50 },
        1: { cellWidth: 'auto' },
      },
      didDrawPage: (data) => {
        // You can add headers/footers to each page if the table spans multiple pages
      }
    });
    return doc.autoTable.previous.finalY;
  };

  drawHeader();

  const companyInfoData = [
    [formData.companyName, t('companyName')],
    [t(`countries.${formData.country}`), t('country')],
    [formData.shortName || 'غير محدد', t('shortName')],
    [formData.commercialNumber, t('commercialNumber')],
    [formData.licenseNumber, t('licenseNumber')],
    [formData.licenseExpiry, t('licenseExpiry')],
    [formData.headquarters, t('headquarters')],
    [formData.branches.join(', ') || 'لا يوجد', t('branches')],
  ];

  let lastY = addSection(t('companyInfo'), companyInfoData, 35);
  
  const contactInfoData = [
    [formData.contactPerson, t('contactPerson1')],
    [formData.jobTitle || 'غير محدد', t('jobTitle')],
    [formData.contactPhone, t('contactPhone')],
    [formData.officialEmail, t('officialEmail')],
    [formData.website || 'لا يوجد', t('website')],
  ];
  if(formData.showSecondaryContact && formData.contactPerson2) {
    contactInfoData.push(...[
        [{content: 'جهة الاتصال الثانية', colSpan: 2, styles: {halign: 'center', fillColor: '#f0f0f0'}}],
        [formData.contactPerson2, t('contactPerson2')],
        [formData.jobTitle2 || 'غير محدد', t('jobTitle')],
        [formData.contactPhone2, t('contactPhone')],
        [formData.officialEmail2, t('officialEmail')],
    ]);
  }
  
  lastY = addSection(t('contactInfo'), contactInfoData, lastY + 10);
  
  const socialMediaData = [
    [formData.facebook || 'لا يوجد', t('facebook')],
    [formData.twitter || 'لا يوجد', t('twitter')],
    [formData.instagram || 'لا يوجد', t('instagram')],
    [formData.whatsapp || 'لا يوجد', t('whatsapp')],
  ];

  lastY = addSection(t('socialMedia'), socialMediaData, lastY + 10);
  
  const adDetailsData = [
    [Object.keys(formData.services).filter(k => formData.services[k]).map(k => t(k)).join(', '), t('serviceType')],
    [t(formData.campaignDuration), t('campaignDuration')],
    [formData.adObjective, t('adObjective')],
  ];

  lastY = addSection(t('adDetails'), adDetailsData, lastY + 10);
  
  const docsData = [
      [formData.commercialLicenseFile ? `مرفق (${formData.commercialLicenseFile.name})` : 'غير مرفق', t('commercialLicenseFile')],
      [formData.tourismLicenseFile ? `مرفق (${formData.tourismLicenseFile.name})` : 'غير مرفق', t('tourismLicenseFile')],
      [formData.additionalDocsFile ? `مرفق (${formData.additionalDocsFile.name})` : 'غير مرفق', t('additionalDocsFile')],
  ];

  addSection('المستندات المطلوبة', docsData, lastY + 10);

  const pdfBlob = doc.output('blob');
  const pdfFile = new File([pdfBlob], `Advertising-Request-${formData.companyName}.pdf`, { type: 'application/pdf' });
  const recipientNumber = '966557123435'; 
  const message = `طلب اعتماد اعلاني لشركة (${formData.companyName})\n\nتجدون تفاصيل الطلب في الملف المرفق.`;

  // Use Web Share API if available, which is better for mobile
  if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
    try {
        await navigator.share({
            title: `طلب اعتماد لشركة ${formData.companyName}`,
            text: message,
            files: [pdfFile],
        });
    } catch (error) {

        // Fallback for when sharing is cancelled or fails
        const encodedMessage = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/${recipientNumber}?text=${encodedMessage}`;
        window.open(whatsappUrl, '_blank');
    }
  } else {
    // Fallback for desktop or browsers that don't support Web Share API
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${recipientNumber}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
    alert("لإرفاق ملف PDF، يرجى حفظه ثم إضافته يدويًا في محادثة الواتساب.");
  }
};