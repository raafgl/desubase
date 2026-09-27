import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface DeleteAllModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  itemCount: number;
}

export const DeleteAllModal: React.FC<DeleteAllModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  itemCount
}) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setIsDeleting(false);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, transform: 'scale(0.96) translateY(8px)' }}
            animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
            exit={{ opacity: 0, transform: 'scale(0.96) translateY(8px)' }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-md bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-500">
                <AlertTriangle size={14} />
                <span className="text-xs font-bold uppercase tracking-[0.15em]">
                  {t('deleteAll')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <span className="text-sm leading-none font-bold">×</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                  {t('deleteAllConfirmTitle')}
                </h3>
                <p className="text-xs text-red-600 dark:text-red-400 font-mono">
                  {itemCount} {itemCount === 1 ? t('entrySingle') : t('entriesCount')}
                </p>
              </div>

              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed font-normal">
                {t('deleteAllConfirmDesc')}
              </p>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-3.5 border-t border-neutral-300 dark:border-neutral-800 bg-[#EBEBE9]/40 dark:bg-[#121212]/40 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={onClose}
                className={`px-4 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 text-xs font-semibold uppercase tracking-[0.15em] transition-colors active:scale-95 ${
                  isDeleting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirm}
                className={`flex items-center gap-1.5 px-4 py-2 border border-red-500/30 bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-[0.15em] transition-opacity active:scale-95 ${
                  isDeleting ? 'opacity-70 cursor-wait' : 'hover:opacity-90'
                }`}
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>{t('deleting')}</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>{t('deleteAll')}</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
