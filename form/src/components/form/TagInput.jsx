import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const TagInput = ({ id, label, icon: Icon, tags, setTags, placeholder, required = false }) => {
  const [inputValue, setInputValue] = useState('');
  const { t } = useTranslation();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && inputValue.trim() !== '') {
      e.preventDefault();
      setTags([...tags, inputValue.trim()]);
      setInputValue('');
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="flex items-center gap-2 text-gray-700 font-semibold">
        {Icon && <Icon className="w-4 h-4 text-[#1e5653]" />}
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      <div className="flex flex-wrap items-center gap-2 p-2 border border-gray-300 rounded-md focus-within:border-[#d4aa7d] focus-within:ring-2 focus-within:ring-[#d4aa7d]/50">
        {tags.map((tag, index) => (
          <div key={index} className="flex items-center gap-1 bg-[#1e5653] text-white text-sm rounded-full px-3 py-1">
            <span>{tag}</span>
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="rounded-full hover:bg-black/20 p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        <Input
          id={id}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-grow border-none focus:ring-0 h-auto p-0"
        />
      </div>
      <p className="text-xs text-gray-500 mt-1">{t('branchesPlaceholder')}</p>
    </div>
  );
};

export default TagInput;