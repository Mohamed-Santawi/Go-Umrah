import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus, Minus } from 'lucide-react';

const CounterInput = ({ label, description, value, onChange }) => (
  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
    <div>
      <Label className="font-semibold text-gray-800 text-base">{label}</Label>
      <p className="text-sm text-gray-500">{description}</p>
    </div>
    <div className="flex items-center gap-3 mt-2 sm:mt-0">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="w-9 h-9 rounded-full border-gray-300 hover:bg-gray-100"
        onClick={() => onChange(value + 1)}
      >
        <Plus className="w-4 h-4 text-[#1e5653]" />
      </Button>
      <span className="text-lg font-bold text-[#1e5653] w-10 text-center">{value}</span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="w-9 h-9 rounded-full border-gray-300 hover:bg-gray-100 disabled:opacity-50"
        onClick={() => onChange(value - 1)}
        disabled={value === 0 || (value === 1 && label === "عدد البالغين")}
      >
        <Minus className="w-4 h-4 text-[#1e5653]" />
      </Button>
    </div>
  </div>
);

export default CounterInput;