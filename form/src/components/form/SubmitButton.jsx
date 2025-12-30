import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Send, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const SubmitButton = ({ delay, isLoading }) => {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className="pt-6"
        >
            <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#d4aa7d] hover:bg-[#c99f6b] text-[#1e5653] font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
                <div className="flex items-center justify-center gap-2">
                    {isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                        <Send className="w-5 h-5" />
                    )}
                    {isLoading ? t('submitting') : t('submitButton')}
                </div>
            </Button>
        </motion.div>
    );
};

export default SubmitButton;