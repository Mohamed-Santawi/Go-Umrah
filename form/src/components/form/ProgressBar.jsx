import React from 'react';
import { Progress } from '@/components/ui/progress';
import { useTranslation } from 'react-i18next';

const ProgressBar = ({ progress }) => {
  const { t } = useTranslation();
  return (
    <div className="w-full px-2 pt-2 mb-4">
        <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold text-[#1e5653]">{t('completionRate')}</span>
            <span className="text-lg font-bold text-[#d4aa7d]">{Math.round(progress)}%</span>
        </div>
      <Progress value={progress} className="w-full h-2" />
    </div>
  );
};

export default ProgressBar;