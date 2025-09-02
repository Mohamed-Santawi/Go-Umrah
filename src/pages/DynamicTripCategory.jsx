import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import TripProductGrid from "../components/TripProductGrid";
import { db } from "../firebase/config";
import { collection, getDocs, query, where } from "firebase/firestore";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

const DynamicTripCategory = () => {
  const { categorySlug } = useParams();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeAccordion, setActiveAccordion] = useState("collapseOne");

  useEffect(() => {
    const fetchCategory = async () => {
      if (!categorySlug) {
        setError("معرف الفئة غير صحيح");
        setLoading(false);
        return;
      }

      try {
        // Fetch category by slug
        const q = query(
          collection(db, "categories"),
          where("slug", "==", categorySlug)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setError("الفئة غير موجودة");
        } else {
          const categoryData = querySnapshot.docs[0].data();
          setCategory({
            id: querySnapshot.docs[0].id,
            ...categoryData,
          });
        }
      } catch (err) {
        setError("فشل في تحميل بيانات الفئة");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCategory();
  }, [categorySlug]);

  // Toggle accordion
  const toggleAccordion = (id) => {
    setActiveAccordion(activeAccordion === id ? "" : id);
  };

  // Render features section for complete Umrah
  const renderCompleteUmrahFeatures = () => (
    <motion.section
      className="py-16 bg-gray-50"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4 relative inline-block"
          >
            ماذا تشمل باقات {category.name}؟
          </motion.h2>
          <p className="text-lg font-bold text-[hsl(45,85%,60%)]">
            خدمات متكاملة لرحلة عمرة مريحة
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-plane text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              تذاكر الطيران
            </h3>
            <p className="text-gray-600">
              تذاكر طيران ذهاب وعودة على خطوط طيران مميزة.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-hotel text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              الإقامة الفندقية
            </h3>
            <p className="text-gray-600">
              إقامة في فنادق مختارة بعناية في مكة المكرمة والمدينة المنورة.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-bus text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              المواصلات
            </h3>
            <p className="text-gray-600">
              مواصلات من وإلى المطار وبين مكة المكرمة والمدينة المنورة.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-utensils text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              الوجبات
            </h3>
            <p className="text-gray-600">وجبات يومية حسب الباقة المختارة.</p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-map-marked-alt text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              زيارة المزارات
            </h3>
            <p className="text-gray-600">
              جولات سياحية لزيارة المزارات في مكة المكرمة والمدينة المنورة.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-user-tie text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              مرشد سياحي
            </h3>
            <p className="text-gray-600">
              مرشد سياحي متخصص لمساعدتك خلال رحلة العمرة.
            </p>
          </div>
        </div>
      </div>
    </motion.section>
  );

  // Render features section for transit Umrah
  const renderTransitUmrahFeatures = () => (
    <motion.section
      className="py-16"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4 relative inline-block"
          >
            لماذا تختار رحلات عمرة ترانزيت؟
          </motion.h2>
          <p className="text-lg font-bold text-[hsl(45,85%,60%)]">
            مميزات رحلات العمرة مع توقف ترانزيت
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-globe text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              استكشاف مدن جديدة
            </h3>
            <p className="text-gray-600">
              فرصة لزيارة واستكشاف مدن عالمية جديدة خلال رحلة العمرة.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-plane-departure text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              راحة من عناء السفر الطويل
            </h3>
            <p className="text-gray-600">
              استراحة من عناء السفر الطويل والاستمتاع بإقامة قصيرة في مدينة
              الترانزيت.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-camera text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              تجربة سياحية مميزة
            </h3>
            <p className="text-gray-600">
              تجربة سياحية مميزة تجمع بين العمرة والسياحة في مدن عالمية.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-shopping-bag text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              فرصة للتسوق
            </h3>
            <p className="text-gray-600">
              فرصة للتسوق في أشهر مراكز التسوق العالمية في مدن الترانزيت.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-utensils text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              تذوق أطعمة جديدة
            </h3>
            <p className="text-gray-600">
              فرصة لتذوق أشهر الأطعمة والمأكولات في مدن الترانزيت.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-map-marked-alt text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              زيارة معالم سياحية
            </h3>
            <p className="text-gray-600">
              زيارة أشهر المعالم السياحية والتاريخية في مدن الترانزيت.
            </p>
          </div>
        </div>
      </div>
    </motion.section>
  );

  // Render features section for flexible Umrah
  const renderFlexibleUmrahFeatures = () => (
    <motion.section
      className="py-16 bg-gray-50"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4 relative inline-block"
          >
            مميزات العمرة المرنة
          </motion.h2>
          <p className="text-lg font-bold text-[hsl(45,85%,60%)]">
            لماذا تختار خدمة العمرة المرنة؟
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-sliders-h text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              مرونة في الاختيار
            </h3>
            <p className="text-gray-600">
              اختر الخدمات التي تحتاجها فقط، وتجاهل ما لا تحتاجه.
            </p>
          </div>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-money-bill-wave text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              توفير في التكاليف
            </h3>
            <p className="text-gray-600">
              ادفع فقط مقابل الخدمات التي تختارها، مما يوفر لك المال.
            </p>
          </div>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-calendar-alt text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              مرونة في المواعيد
            </h3>
            <p className="text-gray-600">
              اختر مواعيد السفر والإقامة التي تناسب جدولك الزمني.
            </p>
          </div>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-hotel text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              تنوع في الخيارات
            </h3>
            <p className="text-gray-600">
              اختر من بين مجموعة متنوعة من الفنادق ووسائل النقل وشركات الطيران.
            </p>
          </div>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-users text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              مناسبة للمجموعات
            </h3>
            <p className="text-gray-600">
              يمكن تخصيص الرحلة لتناسب احتياجات المجموعات والعائلات.
            </p>
          </div>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-headset text-white text-xl"></i>
            </div>
            <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
              دعم على مدار الساعة
            </h3>
            <p className="text-gray-600">
              فريق دعم متخصص لمساعدتك في تخطيط رحلتك وحل أي مشكلة قد تواجهك.
            </p>
          </div>
        </div>
      </div>
    </motion.section>
  );

  // Render FAQ section for complete Umrah
  const renderCompleteUmrahFAQ = () => (
    <motion.section
      className="py-16"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4 relative inline-block"
          >
            الأسئلة الشائعة
          </motion.h2>
          <p className="text-lg font-bold text-[hsl(45,85%,60%)]">
            إجابات على الأسئلة الأكثر شيوعاً حول باقات {category.name}
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-4">
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseOne"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseOne" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseOne")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  ما هي المستندات المطلوبة للحصول على تأشيرة العمرة؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseOne" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseOne" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  المستندات المطلوبة للحصول على تأشيرة العمرة تشمل: جواز سفر
                  ساري المفعول لمدة لا تقل عن 6 أشهر، صورة شخصية بخلفية بيضاء،
                  تذاكر الطيران ذهاباً وإياباً، إثبات الإقامة الفندقية، وشهادة
                  التطعيم ضد فيروس كورونا (إذا كان مطلوباً).
                </p>
              </div>
            )}
          </div>

          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseTwo"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseTwo" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseTwo")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني تعديل الباقة لتناسب احتياجاتي الخاصة؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseTwo" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseTwo" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك تعديل الباقة لتناسب احتياجاتك الخاصة. يرجى التواصل
                  مع فريق خدمة العملاء لدينا لمناقشة التعديلات المطلوبة
                  والتكاليف الإضافية المحتملة.
                </p>
              </div>
            )}
          </div>

          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseThree"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseThree" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseThree")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  ما هي سياسة الإلغاء والاسترداد؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseThree" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseThree" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  سياسة الإلغاء والاسترداد تختلف حسب الباقة والوقت المتبقي قبل
                  موعد السفر. بشكل عام، يمكن استرداد 80% من قيمة الحجز في حالة
                  الإلغاء قبل 30 يوماً من موعد السفر، و50% في حالة الإلغاء قبل
                  15 يوماً، ولا يمكن استرداد أي مبلغ في حالة الإلغاء قبل أقل من
                  15 يوماً من موعد السفر.
                </p>
              </div>
            )}
          </div>

          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseFour"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseFour" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseFour")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني اختيار الفندق الذي أرغب في الإقامة فيه؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseFour" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseFour" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك اختيار الفندق الذي ترغب في الإقامة فيه من قائمة
                  الفنادق المتاحة في كل باقة. يمكنك أيضاً ترقية الإقامة الفندقية
                  مقابل تكلفة إضافية.
                </p>
              </div>
            )}
          </div>

          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseFive"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseFive" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseFive")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل تشمل الباقة تأمين السفر؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseFive" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseFive" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  لا تشمل الباقات الأساسية تأمين السفر، ولكن يمكنك إضافة تأمين
                  السفر مقابل تكلفة إضافية. نوصي بشدة بالحصول على تأمين سفر شامل
                  لتغطية أي حالات طارئة أثناء الرحلة.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );

  // Render FAQ section for flexible Umrah
  const renderFlexibleUmrahFAQ = () => (
    <motion.section
      className="py-16"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4 relative inline-block"
          >
            الأسئلة الشائعة
          </motion.h2>
          <p className="text-lg font-bold text-[hsl(45,85%,60%)]">
            إجابات على الأسئلة الأكثر شيوعاً حول خدمة العمرة المرنة
          </p>
        </div>
        <div className="max-w-4xl mx-auto space-y-4">
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseOne"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseOne" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseOne")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني تعديل الباقة بعد الحجز؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseOne" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseOne" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك تعديل الباقة بعد الحجز خلال فترة زمنية محددة (عادة
                  7 أيام من تاريخ الحجز). بعد هذه الفترة، قد تخضع التعديلات
                  لرسوم إضافية حسب سياسة الإلغاء والتعديل.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseTwo"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseTwo" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseTwo")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني إضافة خدمات إضافية أثناء الرحلة؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseTwo" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseTwo" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك إضافة خدمات إضافية أثناء الرحلة حسب التوفر. يرجى
                  التواصل مع مندوبنا في مكة المكرمة أو المدينة المنورة لترتيب
                  الخدمات الإضافية.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseThree"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseThree" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseThree")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني اختيار فندق غير مدرج في القائمة؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseThree" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseThree" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك اختيار فندق غير مدرج في القائمة. يرجى التواصل مع
                  فريق خدمة العملاء لدينا لمناقشة الخيارات المتاحة والتكاليف
                  الإضافية المحتملة.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseFour"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseFour" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseFour")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني حجز خدمة واحدة فقط؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseFour" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseFour" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك حجز خدمة واحدة فقط مثل الفندق أو المواصلات أو
                  التأشيرة. هذه هي ميزة خدمة العمرة المرنة، حيث يمكنك اختيار
                  الخدمات التي تحتاجها فقط.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseFive"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseFive" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseFive")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  كيف يمكنني الدفع؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseFive" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseFive" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  يمكنك الدفع عبر بطاقة الائتمان أو التحويل البنكي أو الدفع عند
                  الاستلام (لبعض الخدمات). نقبل جميع البطاقات الرئيسية مثل فيزا
                  وماستركارد وأمريكان إكسبريس.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );

  // Render FAQ section for transit Umrah
  const renderTransitUmrahFAQ = () => (
    <motion.section
      className="py-16 bg-gray-50"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4 relative inline-block"
          >
            الأسئلة الشائعة
          </motion.h2>
          <p className="text-lg font-bold text-[hsl(45,85%,60%)]">
            إجابات على الأسئلة الأكثر شيوعاً حول رحلات عمرة ترانزيت
          </p>
        </div>
        <div className="max-w-4xl mx-auto space-y-4">
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseOne"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseOne" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseOne")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل أحتاج إلى تأشيرة لمدينة الترانزيت؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseOne" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseOne" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، تحتاج إلى تأشيرة لمدينة الترانزيت إذا كنت ترغب في الخروج
                  من المطار والإقامة في المدينة. نحن نقوم بتوفير جميع التأشيرات
                  اللازمة لرحلتك ضمن الباقة.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseTwo"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseTwo" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseTwo")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  كم المدة التي سأقضيها في مدينة الترانزيت؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseTwo" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseTwo" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  مدة الإقامة في مدينة الترانزيت تختلف حسب الباقة المختارة، ولكن
                  عادة ما تكون من 2 إلى 5 ليالي. يمكنك اختيار المدة التي تناسبك
                  عند حجز الباقة.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseThree"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseThree" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseThree")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني اختيار مدينة ترانزيت غير المدن المعروضة؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseThree" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseThree" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك اختيار مدينة ترانزيت أخرى غير المدن المعروضة. يرجى
                  التواصل مع فريق خدمة العملاء لدينا لمناقشة الخيارات المتاحة
                  والتكاليف الإضافية المحتملة.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseFour"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseFour" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseFour")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل تشمل الباقة جولات سياحية في مدينة الترانزيت؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseFour" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseFour" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، تشمل معظم باقات عمرة ترانزيت جولة سياحية في مدينة
                  الترانزيت لزيارة أهم المعالم السياحية. يمكنك أيضاً إضافة جولات
                  سياحية إضافية مقابل تكلفة إضافية.
                </p>
              </div>
            )}
          </div>
          <div
            className={`border rounded-lg transition-all duration-300 ${
              activeAccordion === "collapseFive"
                ? "border-[hsl(173,100%,25%)] shadow-lg"
                : "border-[hsl(173,100%,25%)]"
            }`}
          >
            <button
              className={`w-full px-6 py-4 text-right bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] rounded-lg transition-all duration-300 ${
                activeAccordion === "collapseFive" ? "rounded-b-none" : ""
              }`}
              onClick={() => toggleAccordion("collapseFive")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[hsl(173,100%,25%)]">
                  هل يمكنني تعديل مدة الإقامة في مكة المكرمة أو مدينة الترانزيت؟
                </span>
                <i
                  className={`fas fa-chevron-down transition-transform text-[hsl(45,85%,60%)] ${
                    activeAccordion === "collapseFive" ? "rotate-180" : ""
                  }`}
                ></i>
              </div>
            </button>
            {activeAccordion === "collapseFive" && (
              <div className="px-6 pb-4 bg-gray-50 rounded-b-lg">
                <p className="text-gray-600">
                  نعم، يمكنك تعديل مدة الإقامة في مكة المكرمة أو مدينة الترانزيت
                  حسب رغبتك. يرجى التواصل مع فريق خدمة العملاء لدينا لمناقشة
                  التعديلات المطلوبة والتكاليف الإضافية المحتملة.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );

  if (loading) {
    return (
      <>
        <Header />

        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg text-gray-600">جاري التحميل...</div>
          </div>
        </div>

        <Footer />
      </>
    );
  }

  if (error || !category) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg text-red-600 mb-4">
              {error || "الفئة غير موجودة"}
            </div>
            <a
              href="/trips"
              className="bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors"
            >
              العودة إلى الرحلات
            </a>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <motion.section
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <TripProductGrid
          title={category.name}
          description={category.description}
          heroImage={category.imageUrl}
          tripType={categorySlug} // Use slug as tripType for filtering products
        />
      </motion.section>

      {/* Conditional rendering based on category slug */}
      {categorySlug === "رحلات-عمرة-كاملة" && (
        <>
          {renderCompleteUmrahFeatures()}
          {renderCompleteUmrahFAQ()}
        </>
      )}

      {categorySlug === "رحلات-عمرة-ترانزيت" && (
        <>
          {renderTransitUmrahFeatures()}
          {renderTransitUmrahFAQ()}
        </>
      )}

      {categorySlug === "رحلات-عمرة-مرنة" && (
        <>
          {renderFlexibleUmrahFeatures()}
          {renderFlexibleUmrahFAQ()}
        </>
      )}

      <Footer />
    </>
  );
};

export default DynamicTripCategory;
