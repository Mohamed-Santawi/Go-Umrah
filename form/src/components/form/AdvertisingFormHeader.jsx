import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const AdvertisingFormHeader = () => {
    const { t } = useTranslation();

    return (
        <div className="text-center mb-10">
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="flex justify-center items-center gap-4 md:gap-8 mb-6"
            >
                <img src="https://horizons-cdn.hostinger.com/4e7b5249-ae5b-46f1-a28c-bc528d10e410/699450799944ef6fb71e3c9a8da1a0e3.png" alt="Go Umrah Logo" className="w-40 h-auto"/>
                <img src="https://horizons-cdn.hostinger.com/4e7b5249-ae5b-46f1-a28c-bc528d10e410/d1452db20bae4bba92a01295a9611082.png" alt="Taw3ia Logo" className="w-48 h-auto"/>
            </motion.div>
            <h1 className="text-4xl font-bold text-[#d4aa7d] mb-4">{t('formTitle')}</h1>
            <p className="text-lg text-gray-300">{t('formSubtitle')}</p>
        </div>
    );
};

export default AdvertisingFormHeader;