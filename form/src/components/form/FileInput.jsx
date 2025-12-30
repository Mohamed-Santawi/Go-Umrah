import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { UploadCloud, File, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const FileInput = ({ id, name, label, onChange, error, required = true }) => {
  const [fileName, setFileName] = useState('');
  const { t } = useTranslation();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileName(file.name);
    } else {
      setFileName('');
    }
    onChange(e);
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="flex items-center gap-2 text-gray-700 font-semibold">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          accept=".pdf,.jpg,.jpeg,.png"
        />
        <Label
          htmlFor={id}
          className={`flex items-center justify-between w-full p-3 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
            error ? 'border-red-500' : 'border-gray-300 hover:border-[#d4aa7d]'
          }`}
        >
          {fileName ? (
            <div className="flex items-center gap-2 text-gray-700">
              <File className="w-5 h-5 text-[#1e5653]" />
              <span className="truncate max-w-[200px]">{fileName}</span>
            </div>
          ) : (
            <span className="text-gray-500">{t('noFileSelected')}</span>
          )}
          <div className="flex items-center gap-2">
            {fileName && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(id).value = '';
                  setFileName('');
                }}
                className="p-1 rounded-full hover:bg-gray-200"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            )}
            <div className="bg-[#1e5653] text-white px-3 py-1 rounded-md text-sm font-medium flex items-center gap-2">
              <UploadCloud className="w-4 h-4" />
              <span>{t('attachFile')}</span>
            </div>
          </div>
        </Label>
      </div>
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
};

export default FileInput;