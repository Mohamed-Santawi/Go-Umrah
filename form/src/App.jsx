import React, { useEffect, useState, Suspense } from 'react';
import { Helmet } from 'react-helmet';
import AdvertisingForm from '@/components/AdvertisingForm';
import { Toaster } from '@/components/ui/toaster';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Languages } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function LoadingSpinner() {
  return (
    <div className="flex justify-center items-center h-screen w-screen bg-gray-900">
      <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-purple-500"></div>
    </div>
  );
}

function AppContent() {
  const { i18n, t } = useTranslation();
  const [isRtl, setIsRtl] = useState(i18n.language === 'ar');

  useEffect(() => {
    const lang = i18n.language;
    document.documentElement.lang = lang;
    const newIsRtl = lang === 'ar';
    document.documentElement.dir = newIsRtl ? 'rtl' : 'ltr';
    setIsRtl(newIsRtl);
  }, [i18n.language]);

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  return (
    <>
      <Helmet>
        <title>{t('formTitle')} - جو عمرة</title>
        <meta name="description" content={t('formSubtitle')} />
        <meta property="og:title" content={`${t('formTitle')} - جو عمرة`} />
        <meta property="og:description" content={t('formSubtitle')} />
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap" rel="stylesheet"/>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap" rel="stylesheet" />
      </Helmet>
      
      <div className="fixed top-4 right-4 z-50">
          <Button onClick={() => changeLanguage(i18n.language === 'ar' ? 'en' : 'ar')} variant="outline" size="icon" className="bg-white/80 backdrop-blur-sm">
              <Languages className="h-5 w-5" />
          </Button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={i18n.language}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <AdvertisingForm isRtl={isRtl} />
        </motion.div>
      </AnimatePresence>
      <Toaster />
    </>
  );
}

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <AppContent />
    </Suspense>
  );
}

export default App;