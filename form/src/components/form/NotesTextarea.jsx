import React from 'react';
import { Textarea } from '@/components/ui/textarea';

const NotesTextarea = ({ value, onChange }) => (
  <Textarea
    name="notes"
    value={value}
    onChange={onChange}
    placeholder="هل لديك أي طلبات خاصة أو تفضيلات معينة؟"
    className="bg-gray-50 border-gray-200 focus:ring-[#d4aa7d] focus:border-[#d4aa7d] transition duration-300 rounded-lg"
    rows={4}
  />
);

export default NotesTextarea;