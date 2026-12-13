import { useTranslation } from '../context/LanguageContext';
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga, MainView } from '../types';
import { AlertTriangle, X, Trash2 } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ModalMeshBackground } from './ModalMeshBackground';

interface ConfirmModalProps {
  manga: Manga | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  mainView?: MainView;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ manga, isOpen, onClose, onConfirm, mainView = 'database' }) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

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
            className="w-full max-w-md bg-transparent shadow-2xl border border-[#fffcef] rounded-none overflow-hidden relative text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Header Bar */}
            <div className="h-12 border-b border-[#fffcef] px-6 flex items-center justify-between bg-transparent shrink-0 relative z-10">
              <div className="flex items-center gap-2 text-[#fffcef]">
                <AlertTriangle size={14} />
                <span className="text-xs font-bold uppercase tracking-[0.15em]">
                  {t('deleteEntry')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3 relative z-10">
              <p className="text-sm text-[#fffcef] leading-relaxed font-normal">
                {t('confirmDelete')} <strong className="font-bold text-[#fffcef] underline underline-offset-2">{manga.title}</strong>? {t('thisActionCannotBeUndone')}
              </p>
              
              <div className="p-3 border border-[#fffcef] bg-[#fffcef]/10 flex items-center justify-between text-xs font-mono">
                <span className="text-[#fffcef]/80 truncate">{manga.authors || '—'}</span>
                <span className="text-[#fffcef] font-bold">{manga.volumes} {manga.volumes === 1 ? t('vol') : t('vols')}</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-3.5 border-t border-[#fffcef] bg-transparent flex items-center justify-end gap-3 relative z-10">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-4 py-2 border border-[#fffcef] bg-transparent text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
              >
                {t('cancel')}
              </button>
              <button 
                type="button" 
                onClick={onConfirm} 
                className={`flex items-center gap-1.5 px-4 py-2 border border-[#fffcef] bg-[#fffcef] ${sectionActiveTextColor} text-xs font-bold uppercase tracking-[0.15em] hover:bg-[#fffcef]/90 transition-opacity active:scale-95 shadow-sm`}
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

