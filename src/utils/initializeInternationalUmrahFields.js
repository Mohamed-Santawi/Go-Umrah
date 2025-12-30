// Utility script to initialize International Umrah form fields in Firebase
// Run this once to set up the default fields

import { setFormFields } from "../services/formFieldsApi";

export const initializeInternationalFields = async () => {
  const requiredFields = [
    {
      label: "عنوان البرنامج",
      type: "text",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "تاريخ السفر",
      type: "date",
      required: true,
      options: [],
      placeholder: "",
    },
    {
      label: "مدة البرنامج",
      type: "number",
      required: true,
      options: [],
      placeholder: "",
    },
    {
      label: "وجهة السفر",
      type: "select",
      required: true,
      options: [
        { label: "الرياض", extra: 0 },
        { label: "جدة", extra: 0 },
        { label: "الدمام", extra: 0 },
        { label: "الخبر", extra: 0 },
        { label: "أخرى", extra: 0 },
      ],
      hasOtherOption: true,
      placeholder: "",
    },
    {
      label: "الفترة الملكية",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "متعلقة لبرنامج",
      type: "select",
      required: true,
      options: [
        { label: "برنامج كامل", extra: 0 },
        { label: "برنامج جزئي", extra: 0 },
        { label: "برنامج مرن", extra: 0 },
      ],
      placeholder: "",
    },
    {
      label: "الفترة المدنية",
      type: "number",
      required: true,
      options: [],
      placeholder: "",
    },
    {
      label: "الغرفة الرباعية",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "فندق مكة المكرمة",
      type: "text",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "الغرفة الثلاثية",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "فندق المدينة المنورة",
      type: "text",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "الغرفة الثنائية",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "الغرفة الفردية",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "تكلفة الطفل (2-12 سنة)",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
    {
      label: "تكلفة الرضيع (الكل شي)",
      type: "number",
      required: false,
      options: [],
      placeholder: "",
    },
  ];

  try {
    await setFormFields("trip-international", { fields: requiredFields });
    return true;
  } catch (error) {
    return false;
  }
};
