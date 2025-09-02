import React from "react";
import { FaShieldAlt, FaMoneyBillWave, FaHeadset } from "react-icons/fa";
import { motion } from "framer-motion";
import ScrollFadeSection, { ScrollFadeItem } from "./ScrollFadeSection";
import { scrollAnimationVariants } from "../utils/useScrollAnimation";

const whyUs = [
  {
    icon: (
      <svg
        stroke="currentColor"
        fill="currentColor"
        strokeWidth="0"
        viewBox="0 0 512 512"
        className="w-12 h-12 mx-auto text-[hsl(173,100%,25%)]"
        height="1em"
        width="1em"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M466.5 83.7l-192-80a48.15 48.15 0 0 0-36.9 0l-192 80C27.7 91.1 16 108.6 16 128c0 198.5 114.5 335.7 221.5 380.3 11.8 4.9 25.1 4.9 36.9 0C360.1 472.6 496 349.3 496 128c0-19.4-11.7-36.9-29.5-44.3zM256.1 446.3l-.1-381 175.9 73.3c-3.3 151.4-82.1 261.1-175.8 307.7z"></path>
      </svg>
    ),
    title: "حجز آمن",
    text: "نضمن لكم حجز آمن وموثوق لجميع الخدمات مع إمكانية الدفع الإلكتروني",
  },
  {
    icon: (
      <svg
        stroke="currentColor"
        fill="currentColor"
        strokeWidth="0"
        viewBox="0 0 640 512"
        className="w-12 h-12 mx-auto text-[hsl(173,100%,25%)]"
        height="1em"
        width="1em"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M621.16 54.46C582.37 38.19 543.55 32 504.75 32c-123.17-.01-246.33 62.34-369.5 62.34-30.89 0-61.76-3.92-92.65-13.72-3.47-1.1-6.95-1.62-10.35-1.62C15.04 79 0 92.32 0 110.81v317.26c0 12.63 7.23 24.6 18.84 29.46C57.63 473.81 96.45 480 135.25 480c123.17 0 246.34-62.35 369.51-62.35 30.89 0 61.76 3.92 92.65 13.72 3.47 1.1 6.95 1.62 10.35 1.62 17.21 0 32.25-13.32 32.25-31.81V83.93c-.01-12.64-7.24-24.6-18.85-29.47zM48 132.22c20.12 5.04 41.12 7.57 62.72 8.93C104.84 170.54 79 192.69 48 192.69v-60.47zm0 285v-47.78c34.37 0 62.18 27.27 63.71 61.4-22.53-1.81-43.59-6.31-63.71-13.62zM320 352c-44.19 0-80-42.99-80-96 0-53.02 35.82-96 80-96s80 42.98 80 96c0 53.03-35.83 96-80 96zm272 27.78c-17.52-4.39-35.71-6.85-54.32-8.44 5.87-26.08 27.5-45.88 54.32-49.28v57.72zm0-236.11c-30.89-3.91-54.86-29.7-55.81-61.55 19.54 2.17 38.09 6.23 55.81 12.66v48.89z"></path>
      </svg>
    ),
    title: "أسعار تنافسية",
    text: "نوفر باقات وخدمات بأسعار تنافسية تناسب جميع الميزانيات",
  },
  {
    icon: (
      <svg
        stroke="currentColor"
        fill="currentColor"
        strokeWidth="0"
        viewBox="0 0 512 512"
        className="w-12 h-12 mx-auto text-[hsl(173,100%,25%)]"
        height="1em"
        width="1em"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M192 208c0-17.67-14.33-32-32-32h-16c-35.35 0-64 28.65-64 64v48c0 35.35 28.65 64 64 64h16c17.67 0 32-14.33 32-32V208zm176 144c35.35 0 64-28.65 64-64v-48c0-35.35-28.65-64-64-64h-16c-17.67 0-32 14.33-32 32v112c0 17.67 14.33 32 32 32h16zM256 0C113.18 0 4.58 118.83 0 256v16c0 8.84 7.16 16 16 16h16c8.84 0 16-7.16 16-16v-16c0-114.69 93.31-208 208-208s208 93.31 208 208h-.12c.08 2.43.12 165.72.12 165.72 0 23.35-18.93 42.28-42.28 42.28H320c0-26.51-21.49-48-48-48h-32c-26.51 0-48 21.49-48 48s21.49 48 48 48h181.72c49.86 0 90.28-40.42 90.28-90.28V256C507.42 118.83 398.82 0 256 0z"></path>
      </svg>
    ),
    title: "خدمة متميزة",
    text: "فريق خدمة عملاء على مدار الساعة لضمان راحتكم",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        <ScrollFadeSection className="text-center mb-12">
          <motion.h2
            variants={scrollAnimationVariants}
            className="section-title text-[hsl(173,100%,25%)] font-bold text-3xl text-main relative inline-block mb-4"
          >
            لماذا تختار جو عمرة؟
            <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
          </motion.h2>
          <motion.p 
            className="text-gray-600 text-lg"
            variants={scrollAnimationVariants}
            custom={0.2}
          >
            نسعى دائماً لتقديم أفضل الخدمات لضيوف الرحمن
          </motion.p>
        </ScrollFadeSection>
        <ScrollFadeSection 
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
          staggerChildren={true}
        >
          {whyUs.map((item, idx) => (
            <ScrollFadeItem
              key={idx}
              custom={idx * 0.15}
              className="text-center p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300"
            >
              <div className="why-us-icon mb-4">{item.icon}</div>
              <h3 className="why-us-title text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
                {item.title}
              </h3>
              <p className="why-us-text text-gray-600">{item.text}</p>
            </ScrollFadeItem>
          ))}
        </ScrollFadeSection>
      </div>
    </section>
  );
};

export default WhyChooseUs;
