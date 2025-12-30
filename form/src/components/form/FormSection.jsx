import React from 'react';
import { motion } from 'framer-motion';

const FormSection = ({ title, icon: Icon, children, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    className="space-y-6 p-6 bg-slate-50/50 rounded-xl border border-slate-200/80"
  >
    <div className="flex items-center gap-3 border-b border-slate-200 pb-3 mb-6">
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#d4aa7d]/20">
        {Icon && <Icon className="w-5 h-5 text-[#1e5653]" />}
      </div>
      <h2 className="text-xl font-bold text-[#1e5653]">{title}</h2>
    </div>
    {children}
  </motion.div>
);

export default FormSection;