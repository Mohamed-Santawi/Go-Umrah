import React from 'react';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';

const FormField = ({ id, label, icon: Icon, type = 'text', value, name, onChange, placeholder, error, delay, required = true, min, max }) => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const IconComponent = Icon ? <Icon className="w-4 h-4 text-[#1e5653]" /> : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: isRtl ? 20 : -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
      className="space-y-2"
    >
      <Label htmlFor={id} className="flex items-center gap-2 text-gray-700 font-semibold">
        {IconComponent}
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      <Input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`${isRtl ? 'text-right' : 'text-left'} ${error ? 'border-red-500' : 'border-gray-300'} focus:border-[#d4aa7d] focus:ring-[#d4aa7d]`}
        required={required}
        min={min}
        max={max}
      />
      {error && <p className="text-red-500 text-sm">{error}</p>}
    </motion.div>
  );
};

export default FormField;
