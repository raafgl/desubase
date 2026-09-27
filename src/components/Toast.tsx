import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';
import { useTranslation } from '../context/LanguageContext';

interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  const { t } = useTranslation();
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        onClose();
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toast, onClose]);

  return (
    <AnimatePresence>
      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] pointer-events-none">
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, transform: 'translateY(16px) scale(0.96)' }}
            animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
            exit={{ opacity: 0, transform: 'translateY(16px) scale(0.96)' }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-auto flex items-center gap-3.5 px-5 py-3.5 bg-[#171717]/95 dark:bg-[#EDEDED]/95 text-white dark:text-[#121212] border border-neutral-700/60 dark:border-neutral-300/80 rounded-none shadow-2xl backdrop-blur-xl min-w-[280px] max-w-md"
          >
            <div className="shrink-0">
              {toast.type === 'error' ? (
                <div className="p-1 text-red-400 dark:text-red-600">
                  <AlertCircle size={16} strokeWidth={2.5} />
                </div>
              ) : toast.type === 'info' ? (
                <div className="p-1 text-blue-400 dark:text-blue-600">
                  <Info size={16} strokeWidth={2.5} />
                </div>
              ) : (
                <div className="p-1 text-emerald-400 dark:text-emerald-600">
                  <CheckCircle2 size={16} strokeWidth={2.5} />
                </div>
              )}
            </div>

            <div className="flex-1 text-xs font-mono font-medium tracking-wide uppercase">
              {toast.message}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-white dark:hover:text-black hover:bg-white/10 dark:hover:bg-black/10 transition-colors"
              title={t('dismiss')}
            >
              <X size={14} />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

