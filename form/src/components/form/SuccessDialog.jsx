import React from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, Copy } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useTranslation } from 'react-i18next';

const SuccessDialog = ({ isOpen, onClose, requestId }) => {
  const { toast } = useToast();
  const { t } = useTranslation();

  const copyToClipboard = () => {
    if (requestId) {
        navigator.clipboard.writeText(requestId);
        toast({
            title: t('copiedToastTitle'),
            description: t('copiedToastDescription'),
        });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <AlertDialog open={isOpen} onOpenChange={onClose}>
          <AlertDialogContent asChild>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="p-8 text-center bg-white rounded-2xl shadow-2xl border border-gray-100"
            >
              <AlertDialogHeader>
                <div className="flex justify-center mb-4">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1, rotate: 360 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
                  >
                    <CheckCircle className="w-20 h-20 text-[#1e5653]" />
                  </motion.div>
                </div>
                <AlertDialogTitle className="text-2xl font-bold text-[#1e5653]">{t('successDialogTitle')}</AlertDialogTitle>
                <AlertDialogDescription className="text-gray-600 mt-2 text-base">
                  {t('successDialogDescription')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="my-6 p-4 bg-green-50 rounded-lg border-2 border-dashed border-[#1e5653]/30">
                <p className="text-sm text-gray-500 mb-1">{t('successDialogReference')}:</p>
                <div className="flex items-center justify-center gap-3">
                   <p className="text-xl font-bold text-[#1e5653] tracking-widest">{requestId}</p>
                   <button onClick={copyToClipboard} className="p-1.5 rounded-md hover:bg-gray-200 transition-colors">
                      <Copy className="w-5 h-5 text-gray-500"/>
                   </button>
                </div>
              </div>
              <AlertDialogFooter>
                <AlertDialogAction 
                  onClick={onClose}
                  className="w-full bg-[#d4aa7d] hover:bg-[#c99f6b] text-[#1e5653] font-bold"
                >
                  {t('closeButton')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </motion.div>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </AnimatePresence>
  );
};

export default SuccessDialog;