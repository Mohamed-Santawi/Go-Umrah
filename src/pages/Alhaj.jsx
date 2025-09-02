import React from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaUsers, FaGlobe } from "react-icons/fa";

const Alhaj = () => {
  const navigate = useNavigate();
  return (
    <>
      <Header />
      <main className="bg-gray-50 py-20 px-4 min-h-[60vh]">
        <div className="container mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 className="my-8 text-4xl md:text-5xl font-extrabold text-[hsl(173,100%,25%)] relative">
              باقات الحج
               <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h1>
            <p className="text-lg text-gray-500 mt-4 max-w-3xl mx-auto">
              نقدم لكم خيارات متنوعة لتأدية فريضة الحج، مصممة بعناية لتناسب
              الحجاج من داخل المملكة وخارجها، مع ضمان تجربة روحانية ميسرة.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-2 gap-12 max-w-4xl mx-auto">
            <motion.div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-[hsl(173,100%,25%)] cursor-pointer group"
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              onClick={() => navigate("/hajj/domestic")}
            >
              <div className="p-4 bg-emerald-100 rounded-full mb-6">
                <FaUsers className="h-10 w-10 text-[hsl(173,100%,25%)]" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                حج الداخل
              </h3>
              <p className="text-gray-500 flex-grow mb-6">
                باقات مخصصة للمواطنين والمقيمين في المملكة العربية السعودية،
                تشمل خدمات متكاملة من نقل وإقامة وإعاشة لضمان راحتكم.
              </p>
              <div className="flex items-center text-[hsl(173,100%,25%)] font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>اكتشف الباقات</span>
                <FaUsers className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </motion.div>
            <motion.div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-[hsl(173,100%,25%)] cursor-pointer group"
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              onClick={() => navigate("/hajj/international")}
            >
              <div className="p-4 bg-emerald-100 rounded-full mb-6">
                <FaGlobe className="h-10 w-10 text-[hsl(173,100%,25%)]" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                حج الخارج
              </h3>
              <p className="text-gray-500 flex-grow mb-6">
                نستقبل ضيوف الرحمن من جميع أنحاء العالم بباقات شاملة تبدأ من
                الاستقبال في المطار وتستمر حتى إتمام المناسك والعودة بسلام.
              </p>
              <div className="flex items-center text-[hsl(173,100%,25%)] font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>اكتشف الباقات</span>
                <FaGlobe className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default Alhaj;
