import React, { useState, useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Hero from "../components/Hero";
import { Link } from "react-router-dom";
import visa1 from "../assets/visas/visa1.jpg";
import {
  FaPassport,
  FaImage,
  FaPlaneDeparture,
  FaHotel,
  FaCheckCircle,
  FaInfoCircle,
  FaTimes,
} from "react-icons/fa";
import VisaData from "../components/VisaData";
import { db, storage } from "../firebase/config";
import { collection, getDocs, addDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import ImageUploader from "../components/ImageUploader";
import { useAuth } from "../context/AuthContext";

const VisaApply = () => {
  const { currentUser } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [formFields, setFormFields] = useState([]);
  const [formData, setFormData] = useState({});
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchFormFields();
  }, []);

  const fetchFormFields = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "visaFormFields"));
      const fields = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // If no fields exist, initialize with default fields
      if (fields.length === 0) {
        await initializeDefaultFields();
        // Fetch again after initialization
        const newQuerySnapshot = await getDocs(
          collection(db, "visaFormFields")
        );
        const newFields = newQuerySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setFormFields(newFields.sort((a, b) => a.order - b.order));
      } else {
        // Sort fields by order
        setFormFields(fields.sort((a, b) => a.order - b.order));
      }
    } catch (error) {
      console.error("Error fetching form fields:", error);
      setFormFields([]);
    }
  };

  // Initialize default fields if none exist
  const initializeDefaultFields = async () => {
    const defaultFields = [
      {
        label: "صورة من جواز السفر",
        type: "image",
        placeholder: "صورة من جواز السفر",
        required: true,
        order: 1,
      },
      {
        label: "صورة شخصية واضحة",
        type: "image",
        placeholder: "صورة شخصية واضحة",
        required: true,
        order: 2,
      },
      {
        label: "تاريخ الذهاب المرغوب",
        type: "date",
        placeholder: "يرجي ادخال تاريخ السفر كما هو في تذكرة الطيران",
        required: true,
        order: 3,
      },
      {
        label: "تاريخ العودة كما هو في تذكرة الطيران",
        type: "date",
        placeholder: "يجب الا تزيد المدة الاجمالية عن 80 يوم",
        required: true,
        order: 4,
      },
    ];

    try {
      for (const field of defaultFields) {
        await addDoc(collection(db, "visaFormFields"), {
          ...field,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    } catch (err) {
      console.error("Error initializing default fields:", err);
      throw err;
    }
  };

  const handleInputChange = (fieldId, value) => {
    setFormData((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  const handleImageUpload = async (fieldId, e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const storageRef = ref(
        storage,
        `visa-applications/${Date.now()}_${file.name}`
      );
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      handleInputChange(fieldId, url);
    } catch (error) {
      setError("فشل في رفع الصورة. حاول مرة أخرى.");
      console.error("Image upload error:", error);
    }
    setUploading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    const requiredFields = formFields.filter((field) => field.required);
    const missingFields = requiredFields.filter((field) => !formData[field.id]);

    if (missingFields.length > 0) {
      setError("يرجى ملء جميع الحقول المطلوبة.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await addDoc(collection(db, "visaApplications"), {
        ...formData,
        createdAt: new Date(),
        status: "pending",
        // Add user profile data for admin access
        userId: currentUser?.uid || null,
        customerName: currentUser?.displayName || formData.name || "-",
        customerEmail: currentUser?.email || formData.email || "-",
        customerPhone:
          currentUser?.phoneNumber ||
          currentUser?.phone ||
          formData.phone ||
          "-",
      });

      setSuccess("تم إرسال طلب التأشيرة بنجاح! سنتواصل معك قريباً.");
      setFormData({});
      setTimeout(() => {
        setShowForm(false);
        setSuccess("");
      }, 3000);
    } catch (error) {
      setError("فشل في إرسال الطلب. حاول مرة أخرى.");
      console.error("Submit error:", error);
    }

    setSubmitting(false);
  };

  const renderField = (field) => {
    switch (field.type) {
      case "image":
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              {field.label}{" "}
              {field.required && <span className="text-red-500">*</span>}
            </label>
            <ImageUploader
              images={formData[field.id] ? [{ url: formData[field.id] }] : []}
              onUpload={(e) => handleImageUpload(field.id, e)}
              onRemove={() => handleInputChange(field.id, "")}
              uploading={uploading}
              multiple={false}
              label={field.placeholder || "اضغط أو اسحب الصورة هنا للرفع"}
              accept="image/*"
            />
          </div>
        );

      case "date":
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              {field.label}{" "}
              {field.required && <span className="text-red-500">*</span>}
            </label>
            <input
              type="date"
              value={formData[field.id] || ""}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
              placeholder={field.placeholder}
              required={field.required}
            />
          </div>
        );

      default:
        return (
          <div key={field.id} className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              {field.label}{" "}
              {field.required && <span className="text-red-500">*</span>}
            </label>
            <input
              type="text"
              value={formData[field.id] || ""}
              onChange={(e) => handleInputChange(field.id, e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
              placeholder={field.placeholder}
              required={field.required}
            />
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="mt-10">
        <Hero
          title="تفاصيل تأشيرة العمرة "
          description="معلومات شاملة عن تأشيرة العمرة وكيفية الحصول عليها"
          image={visa1}
          isLink={false}
        />
      </div>

      {/* Detailed Information Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            {/* Overview Card */}
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                نظرة عامة على تأشيرة العمرة
              </h2>
              <div className="space-y-4">
                <p className="text-gray-600">
                  تأشيرة العمرة هي تأشيرة رسمية تصدر من وزارة الخارجية السعودية،
                  وتتيح لحاملها دخول المملكة العربية السعودية بغرض أداء مناسك
                  العمرة وزيارة المسجد النبوي الشريف.
                </p>
                <p className="text-gray-600">
                  تم إطلاق نظام التأشيرة الإلكترونية في عام 2019 كجزء من رؤية
                  المملكة 2030 لتسهيل إجراءات الحصول على تأشيرة العمرة وتقليل
                  الوقت والجهد المطلوبين للحصول عليها.
                </p>

                <h4 className="text-xl font-semibold text-gray-900 mt-6 mb-3">
                  خصائص تأشيرة العمرة :
                </h4>
                <ul className="list-disc list-inside space-y-2 text-gray-600">
                  <li>صالحة لمدة 90 يوماً من تاريخ الإصدار</li>
                  <li>تسمح بإقامة تصل إلى 30 يوماً في المملكة</li>
                  <li>تسمح بدخول متعدد خلال فترة صلاحيتها</li>
                  <li>تشمل تأمين طبي أساسي</li>
                  <li>
                    يمكن التقديم عليها مباشرة عبر الإنترنت دون الحاجة لزيارة
                    السفارة أو القنصلية
                  </li>
                  <li>يتم إصدارها خلال 24-48 ساعة في معظم الحالات</li>
                </ul>

                <h4 className="text-xl font-semibold text-gray-900 mt-6 mb-3">
                  من يمكنه التقديم على تأشيرة العمرة ؟
                </h4>
                <p className="text-gray-600">
                  يمكن لمواطني معظم دول العالم التقديم على تأشيرة العمرة بشكل
                  عام، باستثناء بعض الدول التي تتطلب إجراءات خاصة. يجب على
                  المتقدمين استيفاء الشروط والمتطلبات المذكورة أدناه.
                </p>
              </div>
            </div>

            {/* Requirements Card */}
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                متطلبات الحصول على تأشيرة العمرة
              </h2>
              <div className="space-y-6">
                <h4 className="text-xl font-semibold text-gray-900">
                  المستندات المطلوبة:
                </h4>

                <div className="flex items-start space-x-4 rtl:space-x-reverse">
                  <div className="text-[#0c8a4d] mt-1">
                    <FaPassport className="text-2xl" />
                  </div>
                  <div>
                    <h5 className="text-lg font-semibold text-gray-900">
                      جواز سفر ساري المفعول
                    </h5>
                    <p className="text-gray-600">
                      يجب أن يكون جواز السفر ساري المفعول لمدة لا تقل عن 6 أشهر
                      من تاريخ الدخول المتوقع للمملكة، وأن يحتوي على صفحتين
                      فارغتين على الأقل.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 rtl:space-x-reverse">
                  <div className="text-[#0c8a4d] mt-1">
                    <FaImage className="text-2xl" />
                  </div>
                  <div>
                    <h5 className="text-lg font-semibold text-gray-900">
                      صورة شخصية
                    </h5>
                    <p className="text-gray-600">
                      صورة شخصية حديثة بخلفية بيضاء، مقاس 4×6 سم، ويجب أن تكون
                      الصورة ملونة وواضحة وبدون نظارات شمسية.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 rtl:space-x-reverse">
                  <div className="text-[#0c8a4d] mt-1">
                    <FaPlaneDeparture className="text-2xl" />
                  </div>
                  <div>
                    <h5 className="text-lg font-semibold text-gray-900">
                      تذاكر الطيران
                    </h5>
                    <p className="text-gray-600">
                      تأكيد حجز تذاكر الطيران ذهاباً وإياباً، أو تأكيد حجز وسيلة
                      النقل المستخدمة للدخول والخروج من المملكة.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 rtl:space-x-reverse">
                  <div className="text-[#0c8a4d] mt-1">
                    <FaHotel className="text-2xl" />
                  </div>
                  <div>
                    <h5 className="text-lg font-semibold text-gray-900">
                      حجز الفندق
                    </h5>
                    <p className="text-gray-600">
                      تأكيد حجز الإقامة في المملكة خلال فترة العمرة، سواء كان
                      فندقاً أو شقة مفروشة أو سكناً خاصاً.
                    </p>
                  </div>
                </div>

                <h4 className="text-xl font-semibold text-gray-900 mt-8 mb-4">
                  الشروط العامة:
                </h4>
                <ul className="list-disc list-inside space-y-2 text-gray-600">
                  <li>
                    أن يكون المتقدم من مواطني الدول المؤهلة للحصول على تأشيرة
                    العمرة
                  </li>
                  <li>
                    أن يكون الغرض من الزيارة هو أداء العمرة أو زيارة المسجد
                    النبوي الشريف
                  </li>
                  <li>أن يكون لديه تأمين صحي يغطي فترة الإقامة في المملكة</li>
                  <li>أن يكون لديه وسيلة دفع إلكترونية لسداد رسوم التأشيرة</li>
                  <li>ألا يكون ممنوعاً من دخول المملكة لأي سبب من الأسباب</li>
                </ul>
              </div>
            </div>

            {/* Application Steps Card */}
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-8">
                خطوات التقديم على تأشيرة العمرة
              </h2>
              <div className="space-y-10">
                <div className="relative pl-8 border-r-2 border-[#0c8a4d] rtl:border-l-2 rtl:border-r-0 rtl:pl-0 rtl:pr-8">
                  <div className="absolute w-4 h-4 bg-[#0c8a4d] rounded-full -right-[9px] top-0 rtl:right-auto rtl:-left-[9px]"></div>
                  <div className="pr-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      إنشاء حساب
                    </h4>
                    <p className="text-gray-600 mt-2">
                      قم بإنشاء حساب على منصة جو عمرة وتسجيل بياناتك الشخصية.
                    </p>
                  </div>
                </div>

                <div className="relative pl-8 border-r-2 border-[#0c8a4d] rtl:border-l-2 rtl:border-r-0 rtl:pl-0 rtl:pr-8">
                  <div className="absolute w-4 h-4 bg-[#0c8a4d] rounded-full -right-[9px] top-0 rtl:right-auto rtl:-left-[9px]"></div>
                  <div className="pr-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      اختيار نوع التأشيرة
                    </h4>
                    <p className="text-gray-600 mt-2">
                      اختر تأشيرة العمرة الإلكترونية من قائمة أنواع التأشيرات
                      المتاحة.
                    </p>
                  </div>
                </div>

                <div className="relative pl-8 border-r-2 border-[#0c8a4d] rtl:border-l-2 rtl:border-r-0 rtl:pl-0 rtl:pr-8">
                  <div className="absolute w-4 h-4 bg-[#0c8a4d] rounded-full -right-[9px] top-0 rtl:right-auto rtl:-left-[9px]"></div>
                  <div className="pr-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      تعبئة النموذج
                    </h4>
                    <p className="text-gray-600 mt-2">
                      قم بتعبئة نموذج طلب التأشيرة بدقة وتأكد من صحة جميع
                      البيانات المدخلة.
                    </p>
                  </div>
                </div>

                <div className="relative pl-8 border-r-2 border-[#0c8a4d] rtl:border-l-2 rtl:border-r-0 rtl:pl-0 rtl:pr-8">
                  <div className="absolute w-4 h-4 bg-[#0c8a4d] rounded-full -right-[9px] top-0 rtl:right-auto rtl:-left-[9px]"></div>
                  <div className="pr-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      تحميل المستندات
                    </h4>
                    <p className="text-gray-600 mt-2">
                      قم بتحميل المستندات المطلوبة (صورة جواز السفر، الصورة
                      الشخصية، تأكيد حجز تذاكر الطيران، تأكيد حجز الفندق).
                    </p>
                  </div>
                </div>

                <div className="relative pl-8 border-r-2 border-[#0c8a4d] rtl:border-l-2 rtl:border-r-0 rtl:pl-0 rtl:pr-8">
                  <div className="absolute w-4 h-4 bg-[#0c8a4d] rounded-full -right-[9px] top-0 rtl:right-auto rtl:-left-[9px]"></div>
                  <div className="pr-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      دفع الرسوم
                    </h4>
                    <p className="text-gray-600 mt-2">
                      قم بدفع رسوم التأشيرة عبر وسائل الدفع الإلكتروني المتاحة
                      (بطاقة ائتمانية، محفظة إلكترونية، تحويل بنكي).
                    </p>
                  </div>
                </div>

                <div className="relative pl-8 border-r-2 border-[#0c8a4d] rtl:border-l-2 rtl:border-r-0 rtl:pl-0 rtl:pr-8">
                  <div className="absolute w-4 h-4 bg-[#0c8a4d] rounded-full -right-[9px] top-0 rtl:right-auto rtl:-left-[9px]"></div>
                  <div className="pr-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      استلام التأشيرة
                    </h4>
                    <p className="text-gray-600 mt-2">
                      بعد الموافقة على الطلب، ستتلقى التأشيرة عبر البريد
                      الإلكتروني خلال 24-48 ساعة في معظم الحالات.
                    </p>
                  </div>
                </div>

                <div className="text-center mt-12">
                  <button
                    onClick={() => setShowForm(true)}
                    className="inline-block cursor-pointer bg-[#0c8a4d] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#0a6e3d] transition-colors duration-300"
                  >
                    تقديم طلب تأشيرة العمرة
                  </button>
                </div>
              </div>
            </div>

            {/* FAQ Card */}
            <div className="bg-white rounded-lg shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                الأسئلة الشائعة
              </h2>
              <div className="space-y-6">
                <div className="border-b pb-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    ما هي مدة صلاحية تأشيرة العمرة ؟
                  </h4>
                  <p className="text-gray-600">
                    تأشيرة العمرة صالحة لمدة 90 يوماً من تاريخ إصدارها، وتسمح
                    بإقامة تصل إلى 30 يوماً في المملكة.
                  </p>
                </div>

                <div className="border-b pb-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    هل يمكنني زيارة مدن أخرى غير مكة المكرمة والمدينة المنورة
                    بتأشيرة العمرة؟
                  </h4>
                  <p className="text-gray-600">
                    نعم، يمكنك زيارة جميع مدن المملكة المفتوحة للسياحة بتأشيرة
                    العمرة .
                  </p>
                </div>

                <div className="border-b pb-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    هل يمكنني تمديد تأشيرة العمرة ؟
                  </h4>
                  <p className="text-gray-600">
                    نعم، يمكن تمديد تأشيرة العمرة لفترة إضافية من داخل المملكة
                    عبر منصة أبشر أو مكاتب الجوازات.
                  </p>
                </div>

                <div className="border-b pb-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    هل يمكنني التقديم على تأشيرة العمرة بنفسي؟
                  </h4>
                  <p className="text-gray-600">
                    نعم، يمكنك التقديم على تأشيرة العمرة بنفسك عبر منصة جو عمرة
                    أو عبر وكالات العمرة المعتمدة.
                  </p>
                </div>

                <div className="border-b pb-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    ما هي المدة المطلوبة للحصول على تأشيرة العمرة ؟
                  </h4>
                  <p className="text-gray-600">
                    عادة ما يتم إصدار تأشيرة العمرة خلال 24-48 ساعة من تقديم
                    الطلب واستيفاء جميع المتطلبات.
                  </p>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    هل يمكنني أداء العمرة في موسم الحج بتأشيرة العمرة ؟
                  </h4>
                  <p className="text-gray-600">
                    لا، لا يمكن استخدام تأشيرة العمرة لدخول المملكة خلال موسم
                    الحج. يجب الحصول على تأشيرة حج خاصة لأداء مناسك الحج.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visa Application Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-[#0c8a4d]">
                  طلب تأشيرة العمرة
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl cursor-pointer"
                >
                  <FaTimes />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {formFields.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  لا توجد حقول متاحة في النموذج حالياً. يرجى التواصل مع الإدارة.
                </div>
              ) : (
                formFields.map(renderField)
              )}

              {error && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">
                  {error}
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-lg">
                  {success}
                </div>
              )}

              <div className="flex justify-end gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="cursor-pointer px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading || formFields.length === 0}
                  className="cursor-pointer px-6 py-2 bg-[#0c8a4d] text-white rounded-lg hover:bg-[#0a6e3d] transition-colors disabled:opacity-50"
                >
                  {submitting ? "جاري الإرسال..." : "طلب التأشيرة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default VisaApply;
