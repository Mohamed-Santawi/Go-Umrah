import React from 'react';
import { motion } from 'framer-motion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const CheckboxGroup = ({ options, selected, onChange, error, showOtherField, otherValue, onOtherChange, otherFieldName, otherPlaceholder }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {options.map(({ id, label }) => (
        <div key={id} className="flex items-center space-x-2 space-x-reverse">
          <Checkbox
            id={id}
            name={id}
            checked={selected[id]}
            onCheckedChange={() => onChange(id)}
            className="w-5 h-5 border-gray-400 data-[state=checked]:bg-[#1e5653] data-[state=checked]:border-[#1e5653]"
          />
          <Label
            htmlFor={id}
            className="text-base font-medium text-gray-700 cursor-pointer"
          >
            {label}
          </Label>
        </div>
      ))}
    </div>
    {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

    {showOtherField && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-4"
        >
            <Textarea
                name={otherFieldName}
                value={otherValue}
                onChange={onOtherChange}
                placeholder={otherPlaceholder}
                className="text-right border-gray-300 focus:border-[#d4aa7d] focus:ring-[#d4aa7d]"
            />
        </motion.div>
    )}
  </div>
);

export default CheckboxGroup;