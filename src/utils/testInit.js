// Test script to initialize trip form fields
// Run this in browser console while logged in as admin

import { setFormFields } from "../services/formFieldsApi";

const DEFAULT_TRIP_FIELDS = [
  {
    id: "infants",
    label: "عدد الرضع",
    type: "radio",
    required: true,
    options: [
      { label: "لا يرافقني طفل", extra: 0 },
      { label: "نعم معي رضيع أقل من سنتين", extra: 750 },
      {
        label: "نعم معي طفل أكبر من سنتين لا يحتاج سرير أو مقعد باص",
        extra: 1250,
      },
    ],
    order: 1,
  },
  {
    id: "madinah_duration",
    label: "مدة فترة المدنية",
    type: "text",
    required: true,
    placeholder: "مدة فترة المدنية",
    order: 2,
  },
  {
    id: "makkah_duration",
    label: "مدة فترة المكية",
    type: "text",
    required: true,
    placeholder: "مدة فترة المكية",
    order: 3,
  },
  {
    id: "program_duration",
    label: "مدة البرنامج",
    type: "text",
    required: true,
    placeholder: "مدة البرنامج",
    order: 4,
  },
];

// Initialize fields
setFormFields("trip", { fields: DEFAULT_TRIP_FIELDS })
  .then(() => {
    console.log("✅ Trip fields initialized successfully!");
    alert("تم تهيئة الحقول بنجاح!");
  })
  .catch((error) => {
    console.error("❌ Error initializing fields:", error);
    alert("حدث خطأ في التهيئة: " + error.message);
  });
