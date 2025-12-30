import jsPDF from 'jspdf';
import 'jspdf-autotable';
// This asset is not available. Please handle this.
// import Amiri from '@/assets/Amiri-Regular.ttf'; 

export const generatePdfAndSendMessage = (requestId, formData, serviceOptions, hotelTypeOptions) => {
  const doc = new jsPDF();

  const addAmiriFont = () => {
    // Since the font file is not available, we will fallback to a default font.
    // In a real scenario, you'd ensure the font file exists at the specified path.
    try {
        // const font = Amiri;
        // const fontName = 'Amiri';
        // const fontStyle = 'normal';
        // doc.addFileToVFS('Amiri-Regular.ttf', font);
        // doc.addFont('Amiri-Regular.ttf', fontName, fontStyle);
        // doc.setFont(fontName, fontStyle);
        doc.setFont('helvetica', 'normal');
    } catch (e) {

        doc.setFont('helvetica', 'normal');
    }
  };
  
  addAmiriFont();

  const reverseText = (text) => {
    if (/[\u0600-\u06FF]/.test(text)) { // Basic check for Arabic characters
        return text.split('').reverse().join('');
    }
    return text;
  }

  const drawHeader = () => {
    doc.setFontSize(22);
    doc.setTextColor(29, 86, 83);
    doc.text(reverseText('تفاصيل طلب العمرة'), 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`${reverseText('رقم الطلب:')} ${requestId}`, 105, 30, { align: 'center' });
    doc.setLineWidth(0.5);
    doc.setDrawColor(212, 170, 125);
    doc.line(20, 35, 190, 35);
  };

  const getSelectedOptions = (options, selected, otherText) => {
    const selectedLabels = options
      .filter(opt => selected[opt.id])
      .map(opt => reverseText(opt.label));
    if (selected.otherServices && otherText) {
      selectedLabels.push(`${reverseText('خدمات أخرى:')} ${reverseText(otherText)}`);
    }
    if (selected.otherHotels && otherText) {
      selectedLabels.push(`${reverseText('خيارات أخرى:')} ${reverseText(otherText)}`);
    }
    return selectedLabels.join('\n');
  };

  const bodyData = [
    [reverseText(formData.fullName), reverseText('الاسم الكامل')],
    [reverseText(formData.phoneNumber), reverseText('رقم الجوال')],
    [reverseText(formData.email), reverseText('البريد الإلكتروني')],
    [reverseText(formData.travelDate), reverseText('تاريخ السفر المتوقع')],
    [reverseText(`${formData.programDuration} أيام`), reverseText('مدة البرنامج')],
    [reverseText(`${formData.makkahPeriod} أيام`), reverseText('الإقامة في مكة')],
    [reverseText(`${formData.madinahPeriod} أيام`), reverseText('الإقامة في المدينة')],
    [reverseText(`${formData.adults}`), reverseText('عدد البالغين')],
    [reverseText(`${formData.children}`), reverseText('عدد الأطفال')],
    [reverseText(`${formData.infants}`), reverseText('عدد الرضع')],
    [{ content: getSelectedOptions(serviceOptions, formData.services, formData.otherServicesText), colSpan: 2, styles: { halign: 'right', font: 'Amiri' } }],
    [{ content: reverseText('باقة الخدمات'), colSpan: 2, styles: { halign: 'center', fillColor: [243, 244, 246] } }],
    [{ content: getSelectedOptions(hotelTypeOptions, formData.hotelTypes, formData.otherHotelsText), colSpan: 2, styles: { halign: 'right', font: 'Amiri' } }],
    [{ content: reverseText('مستوى الإقامة'), colSpan: 2, styles: { halign: 'center', fillColor: [243, 244, 246] } }],
    [reverseText(formData.notes || 'لا يوجد'), reverseText('طلبات خاصة')],
  ];

  drawHeader();

  doc.autoTable({
    startY: 40,
    head: [[reverseText('التفاصيل'), reverseText('البند')]],
    body: bodyData,
    theme: 'grid',
    headStyles: {
      fillColor: [29, 86, 83],
      textColor: 255,
      halign: 'center',
      font: 'Amiri'
    },
    bodyStyles: {
      halign: 'right',
      font: 'Amiri'
    },
    columnStyles: {
      0: { halign: 'right' },
      1: { halign: 'right', fontStyle: 'bold' }
    },
    didParseCell: function (data) {
        // Fallback font handling
    }
  });

  doc.setFontSize(10);
  doc.setTextColor(150);
  doc.text(reverseText('تم إنشاء هذا الطلب بواسطة نظام جو عمرة - تاريخ الإنشاء: ') + new Date().toLocaleDateString(), 105, doc.internal.pageSize.height - 10, { align: 'center' });

  const pdfBlob = doc.output('blob');
  const pdfFile = new File([pdfBlob], `GoUmrah-Request-${requestId}.pdf`, { type: 'application/pdf' });
  const recipientNumber = '966538550680';
  const message = `مرحباً جو عمرة،\n\nأود مشاركة تفاصيل طلب العمرة الخاص بي.\nالرقم المرجعي: ${requestId}\n\nتجدون التفاصيل في الملف المرفق.`;

  if (navigator.share) {
    navigator.share({
      title: 'طلب عمرة',
      text: message,
      files: [pdfFile],
    }).catch((error) => );
  } else {
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${recipientNumber}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
    alert("لإرفاق ملف PDF، يرجى إضافته يدويًا في محادثة الواتساب. لم يتمكن المتصفح من مشاركة الملف تلقائيًا.");
  }
};