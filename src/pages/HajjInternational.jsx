import React from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { motion } from "framer-motion";
import { FaGlobe } from "react-icons/fa";

const HajjInternational = () => (
  <>
    <Header />
    <main className="flex flex-col items-center justify-center min-h-[60vh] mt-14 bg-gray-50 py-20 px-4">
      <motion.div
        className="bg-white rounded-xl shadow-lg p-10 flex flex-col items-center"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <motion.div
          initial={{ scale: 1 }}
          animate={{ scale: 1.15 }}
          transition={{
            repeat: Infinity,
            repeatType: "reverse",
            duration: 1.2,
          }}
          className="mb-6"
        >
          <FaGlobe className="h-16 w-16 text-emerald-500" />
        </motion.div>
        <motion.h2
          className="text-3xl font-bold text-emerald-800 mb-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.7 }}
        >
          قريباً
        </motion.h2>
        <motion.p
          className="text-lg text-gray-700 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.7 }}
        >
          سيتم إطلاق باقات حج الخارج قريباً بإذن الله. تابعونا للمزيد من
          التفاصيل والعروض.
        </motion.p>
      </motion.div>
    </main>
    <Footer />
  </>
);

export default HajjInternational;
