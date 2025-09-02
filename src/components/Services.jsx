import {
  FaKaaba,
  FaHiking,
  FaPlaneDeparture,
  FaHotel,
  FaTrain,
  FaPassport,
  FaShuttleVan,
  FaStore,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import React from "react";
import { motion } from "framer-motion";
import ScrollFadeSection, { ScrollFadeItem } from "./ScrollFadeSection";
import { scrollAnimationVariants } from "../utils/useScrollAnimation";

const services = [
  {
    title: "باقات العمرة",
    description:
      "نقدم باقات عمرة مصممة بعناية لتناسب جميع الميزانيات والاحتياجات، مع خيارات إقامة فاخرة وخدمات متكاملة لرحلة روحانية هادئة.",
    link: "/umrah",
    icon: <FaKaaba className="h-8 w-8 text-white" />,
    iconBg: "from-emerald-500 to-emerald-600",
  },
  {
    title: "باقات الحج",
    description:
      "انضموا إلينا في رحلة العمر مع برامج حج متكاملة تشمل كافة الخدمات، من الإقامة الفاخرة إلى النقل المريح، لضمان تأدية مناسككم بيسر وطمأنينة.",
    link: "/alhaj",
    icon: <FaHiking className="h-8 w-8 text-white" />,
    iconBg: "from-blue-500 to-blue-600",
  },
  {
    title: "حجز الطيران",
    description:
      "ابحث وقارن بين آلاف الرحلات الجوية من جميع أنحاء العالم إلى الأراضي المقدسة بأسعار تنافسية، مع خيارات مرنة تناسب جدولكم.",
    link: "/flights",
    icon: <FaPlaneDeparture className="h-8 w-8 text-white" />,
    iconBg: "from-purple-500 to-purple-600",
  },
  {
    title: "الفنادق",
    description:
      "اختر إقامتك المثالية من بين مجموعة واسعة من الفنادق الفاخرة والاقتصادية بالقرب من الحرمين الشريفين، مع تقييمات حقيقية وصور واضحة.",
    link: "/makkah-hotels",
    icon: <FaHotel className="h-8 w-8 text-white" />,
    iconBg: "from-orange-500 to-orange-600",
  },
  {
    title: "قطار الحرمين",
    description:
      "تنقلوا بسرعة وراحة فائقة بين مكة المكرمة والمدينة المنورة عبر قطار الحرمين الشريفين. احجزوا تذاكركم بسهولة واستمتعوا برحلة عصرية وآمنة.",
    link: "/transportation/haramain-train",
    icon: <FaTrain className="h-8 w-8 text-white" />,
    iconBg: "from-green-500 to-green-600",
  },
  {
    title: "التأشيرات",
    description:
      "نبسط لكم إجراءات الحصول على تأشيرتكم السعودية. نوفر خدمة كاملة وسريعة لإصدار كافة أنواع التأشيرات لتبدأ رحلتكم بلا أي عناء.",
    link: "/visas",
    icon: <FaPassport className="h-8 w-8 text-white" />,
    iconBg: "from-red-500 to-red-600",
  },
  {
    title: "النقل",
    description:
      "استمتعوا بخدمات نقل خاصة ومريحة من المطار إلى الفندق وبين المشاعر المقدسة. أسطول من السيارات الحديثة في خدمتكم على مدار الساعة.",
    link: "/transportation",
    icon: <FaShuttleVan className="h-8 w-8 text-white" />,
    iconBg: "from-indigo-500 to-indigo-600",
  },
  {
    title: "المتجر",
    description:
      "تسوق كل ما تحتاجه لرحلتك من إحرامات وهدايا تذكارية ومنتجات إسلامية من متجرنا الإلكتروني، مع توصيل سريع وموثوق.",
    link: "/store",
    icon: <FaStore className="h-8 w-8 text-white" />,
    iconBg: "from-pink-500 to-pink-600",
  },
];

const Services = () => {
  const sectionRef = React.useRef(null);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new window.IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="services"
      ref={sectionRef}
      className={`py-20 bg-gray-50 transition-all duration-700${
        isVisible ? " animate-fade-in-up" : ""
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollFadeSection className="text-center mb-16">
          <motion.h2
            className="text-4xl md:text-5xl font-bold text-[hsl(173,100%,25%)] mb-4"
            variants={scrollAnimationVariants}
          >
            خدماتنا المميزة
          </motion.h2>
          <motion.p
            className="text-xl text-[hsl(45_85%_60%)] max-w-3xl mx-auto font-bold"
            variants={scrollAnimationVariants}
            custom={0.2}
          >
            نوفر لكم مجموعة شاملة من الخدمات لجعل رحلتكم المقدسة مريحة ومباركة
          </motion.p>
        </ScrollFadeSection>
        <ScrollFadeSection
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
          staggerChildren={true}
        >
          {services.map((service, idx) => (
            <ScrollFadeItem
              key={service.title}
              className="bg-white rounded-xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 card-hover group flex flex-col"
              custom={idx * 0.12}
            >
              <div
                className={`service-icon bg-gradient-to-br ${service.iconBg} group-hover:scale-110 transition-transform duration-300 flex items-center justify-center w-14 h-14 rounded-full mx-auto mb-4`}
              >
                {service.icon}
              </div>
              <h3 className="text-xl font-bold text-[hsl(173,100%,25%)] mb-3 text-center">
                {service.title}
              </h3>
              <p className="text-gray-600 text-center mb-4 leading-relaxed flex-grow">
                {service.description}
              </p>
              <div className="w-full mt-auto flex justify-center">
                <Link
                  to={service.link}
                  className={`relative inline-block px-5 py-2 font-semibold text-[hsl(173,100%,25%)] bg-white border-2 border-[hsl(173,100%,25%)] rounded-full transition-all duration-300 hover:bg-[hsl(173,100%,25%)] hover:text-white group focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] font-arabic`}
                >
                  <span className="relative z-10">عرض التفاصيل</span>
                  <span className="absolute left-1/2 bottom-0 w-0 h-[3px] bg-[hsl(173,100%,25%)] group-hover:w-4/5 transition-all duration-300 -translate-x-1/2"></span>
                </Link>
              </div>
            </ScrollFadeItem>
          ))}
        </ScrollFadeSection>
      </div>
    </section>
  );
};

export default Services;
