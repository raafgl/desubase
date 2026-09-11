import { useTranslation } from '../context/LanguageContext';
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga } from '../types';
import { AlertTriangle, X, Trash2 } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ConfirmModalProps {
  manga: Manga | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ manga, isOpen, onClose, onConfirm }) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && manga && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 dark:bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            className="w-full max-w-md bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-500">
                <AlertTriangle size={14} />
                <span className="text-xs font-bold uppercase tracking-[0.15em]">
                  {t('deleteEntry')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3">
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed font-normal">
                {t('confirmDelete')} <strong className="font-bold text-neutral-900 dark:text-neutral-100 underline decoration-red-500 decoration-2 underline-offset-2">{manga.title}</strong>? {t('thisActionCannotBeUndone')}
              </p>
              
              <div className="p-3 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-500 truncate">{manga.authors || '—'}</span>
                <span className="text-red-600 dark:text-red-400 font-bold">{manga.volumes} {manga.volumes === 1 ? t('vol') : t('vols')}</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-3.5 border-t border-neutral-300 dark:border-neutral-800 bg-[#EBEBE9]/40 dark:bg-[#121212]/40 flex items-center justify-end gap-3">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 text-xs font-semibold uppercase tracking-[0.15em] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
              >
                {t('cancel')}
              </button>
              <button 
                type="button" 
                onClick={onConfirm} 
                className="flex items-center gap-1.5 px-4 py-2 border border-red-500/30 bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity active:scale-95"
              >
                <Trash2 size={13} />
                <span>{t('confirmDeletion')}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

