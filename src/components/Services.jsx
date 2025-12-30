import {
  FaKaaba,
  FaHiking,
  FaPlaneDeparture,
  FaHotel,
  FaTrain,
  FaPassport,
  FaShuttleVan,
  FaStore,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import React from "react";
import { motion } from "framer-motion";
import ScrollFadeSection, { ScrollFadeItem } from "./ScrollFadeSection";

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
    title: "السياحة",
    description:
      "اكتشف أهم المزارات الإسلامية والتاريخية في مكة المكرمة والمدينة المنورة مع جولات سياحية مميزة وبرامج متكاملة لزيارة الأماكن المقدسة.",
    link: "/attractions",
    icon: <FaMapMarkerAlt className="h-8 w-8 text-white" />,
    iconBg: "from-green-500 to-green-600",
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
  return (
    <section id="services" className="py-12 sm:py-16 lg:py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollFadeSection className="text-center mb-12 sm:mb-16">
          <motion.h2
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[hsl(173,100%,25%)] mb-4"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 1 }}
          >
            خدماتنا المميزة
          </motion.h2>
          <motion.p
            className="text-lg sm:text-xl text-[hsl(45_85%_60%)] max-w-3xl mx-auto font-bold px-4"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            نوفر لكم مجموعة شاملة من الخدمات لجعل رحلتكم المقدسة مريحة ومباركة
          </motion.p>
        </ScrollFadeSection>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {services.map((service, idx) => (
            <motion.div
              key={service.title}
              className="bg-white rounded-xl p-4 sm:p-6 shadow-lg hover:shadow-2xl transition-all duration-300 card-hover group flex flex-col"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: idx * 0.1 }}
            >
              <div
                className={`service-icon bg-gradient-to-br ${service.iconBg} group-hover:scale-110 transition-transform duration-300 flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full mx-auto mb-4`}
              >
                {service.icon}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[hsl(173,100%,25%)] mb-3 text-center">
                {service.title}
              </h3>
              <p className="text-gray-600 text-center mb-4 leading-relaxed flex-grow text-sm sm:text-base">
                {service.description}
              </p>
              <div className="w-full mt-auto flex justify-center">
                <Link
                  to={service.link}
                  className={`relative inline-block px-4 sm:px-5 py-2 font-semibold text-[hsl(173,100%,25%)] bg-white border-2 border-[hsl(173,100%,25%)] rounded-full transition-all duration-300 hover:bg-[hsl(173,100%,25%)] hover:text-white group focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] font-arabic text-sm sm:text-base`}
                >
                  <span className="relative z-10">عرض التفاصيل</span>
                  <span className="absolute left-1/2 bottom-0 w-0 h-[3px] bg-[hsl(173,100%,25%)] group-hover:w-4/5 transition-all duration-300 -translate-x-1/2"></span>
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Services;
