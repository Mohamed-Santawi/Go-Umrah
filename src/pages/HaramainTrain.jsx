import { motion } from "framer-motion";
import Header from "../components/Header";
import Footer from "../components/Footer";

const HaramainTrain = () => {
  const fadeInUp = {
    initial: { opacity: 0, y: 60 },
    animate: { opacity: 1, y: 50 },
    transition: { duration: 0.9, ease: [0.25, 0.46, 0.45, 0.94] },
  };

  const rotate = {
    initial: { rotate: -10 },
    animate: { rotate: 10 },
    transition: {
      duration: 0.8,
      repeat: Infinity,
      repeatType: "reverse",
      ease: "easeInOut"
    }
  };

  return (
    <div dir="rtl">
      <Header />
      <main className="min-h-screen bg-gray-50 py-20 px-4 flex items-center justify-center">
        <motion.div
          className="bg-white rounded-xl shadow-lg p-10 flex flex-col items-center max-w-2xl mx-auto"
          initial="initial"
          animate="animate"
          variants={fadeInUp}
        >
          <motion.div
            className="mb-6"
            variants={rotate}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-16 w-16"
              style={{ color: "hsl(173,100%,25%)" }}
            >
              <rect width="16" height="16" x="4" y="3" rx="2"></rect>
              <path d="M4 11h16"></path>
              <path d="M12 3v8"></path>
              <path d="m8 19-2 3"></path>
              <path d="m18 22-2-3"></path>
              <path d="M8 15h0"></path>
              <path d="M16 15h0"></path>
            </svg>
          </motion.div>
          <motion.h2
            className="text-3xl font-bold mb-4 text-center"
            style={{ color: "hsl(173,100%,25%)" }}
            variants={{
              initial: { opacity: 0, y: 10 },
              animate: { opacity: 1, y: 0 },
              transition: { delay: 0.2, duration: 0.6 }
            }}
          >
            قريباً
          </motion.h2>
          <motion.p
            className="text-lg text-gray-700 text-center leading-relaxed"
            variants={{
              initial: { opacity: 0, y: 10 },
              animate: { opacity: 1, y: 0 },
              transition: { delay: 0.4, duration: 0.6 }
            }}
          >
            قريباً سيتم إطلاق خدمة حجز تذاكر قطار الحرمين مباشرة عبر منصتنا. خدمة متكاملة تتيح لكم حجز رحلاتكم بين مكة المكرمة والمدينة المنورة بكل سهولة ويسر.
          </motion.p>
          <motion.div
            className="mt-8"
            variants={{
              initial: { opacity: 0, scale: 0.8 },
              animate: { opacity: 1, scale: 1 },
              transition: { delay: 0.6, duration: 0.6 }
            }}
          >
            <span
              className="inline-flex items-center px-6 py-3 rounded-full text-white transition-all duration-300 hover:scale-105"
              style={{ backgroundColor: "hsl(173,100%,25%)" }}
            >
              ترقبوا الخدمة قريباً
            </span>
          </motion.div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default HaramainTrain;