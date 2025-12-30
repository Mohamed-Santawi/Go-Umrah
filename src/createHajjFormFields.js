// Script to create Hajj form fields in Firestore
import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc } from "firebase/firestore";

// Your Firebase config (replace with your actual config)
const firebaseConfig = {
  // Add your Firebase config here
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const REQUIRED_FIELDS = [
  { label: "اسم الحاج", type: "text", required: true, options: [] },
  { label: "رقم الجوال", type: "tel", required: true, options: [] },
  { label: "تاريخ السفر المطلوب", type: "date", required: true, options: [] },
  {
    label: "عدد البالغين",
    type: "text",
    required: true,
    placeholder: "عدد البالغين (فوق 11 سنة)",
    options: [],
  },
  {
    label: "عدد الاطفال",
    type: "text",
    required: true,
    placeholder: "عدد الاطفال ( من 2-11) سنة",
    options: [],
  },
  {
    label: "عدد الرضع",
    type: "text",
    required: true,
    placeholder: "عدد الرضع ( من (0-2) سنة",
    options: [],
  },
  {
    label: "مدة الفترة المدنية",
    type: "text",
    required: true,
    placeholder: "اكتب مدة الفترة المدنية",
    options: [],
  },
  {
    label: "مدة الفترة المكيه",
    type: "text",
    required: true,
    placeholder: "مدة الفترة المكية",
    options: [],
  },
  {
    label: "مدة البرنامج",
    type: "text",
    required: true,
    placeholder: "مدة فترة البرنامج",
    options: [],
  },
  { label: "صورة من جواز السفر", type: "image", required: true, options: [] },
  {
    label: "إختر الخدمات المطلوبة",
    type: "checkbox",
    required: false,
    options: [],
  },
  {
    label: "إختر الفنادق المطلوبة",
    type: "checkbox",
    required: false,
    options: [],
  },
  {
    label:
      "هل لديك ملاحظات إضافية على البرنامج أو مقترحات تساعدنا على تحسين الخدمة؟",
    type: "textarea",
    required: false,
    options: [],
  },
];

async function createHajjFormFields() {
  try {

    // Create hajj-international form fields
    await setDoc(doc(db, "hajjFormFields", "hajj-international"), {
      fields: REQUIRED_FIELDS,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Create hajj-domestic form fields
    await setDoc(doc(db, "hajjFormFields", "hajj-domestic"), {
      fields: REQUIRED_FIELDS,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

  } catch (error) {

  }
}

// Run the function
createHajjFormFields();
