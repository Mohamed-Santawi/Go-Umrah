import React from 'react';
import { motion } from 'framer-motion';

const FormHeader = () => (
  <div className="text-center mb-10">
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="flex justify-center mb-6"
    >
      <img src="https://horizons-cdn.hostinger.com/4e7b5249-ae5b-46f1-a28c-bc528d10e410/699450799944ef6fb71e3c9a8da1a0e3.png" alt="Go Umrah Logo" className="w-48 h-auto"/>
    </motion.div>
    <h1 className="text-4xl font-bold text-[#d4aa7d] mb-4">صمم عمرتك بنفسك مع جو عمرة</h1>
    <p className="text-lg text-gray-300">املأ النموذج لتبدأ رحلتك الإيمانية معنا</p>
  </div>
);

export default FormHeader;