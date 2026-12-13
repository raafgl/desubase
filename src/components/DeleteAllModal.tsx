import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { MainView } from '../types';
import { ModalMeshBackground } from './ModalMeshBackground';

interface DeleteAllModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  itemCount: number;
  mainView?: MainView;
}

export const DeleteAllModal: React.FC<DeleteAllModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  itemCount,
  mainView = 'database'
}) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();
  const [isDeleting, setIsDeleting] = useState(false);

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setIsDeleting(false);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // Escape cancels, like every other modal (it never confirms the deletion).
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDeleting, onClose]);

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
            className="w-full max-w-md bg-transparent shadow-2xl border border-[#fffcef] rounded-none overflow-hidden relative text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            <div className="h-12 border-b border-[#fffcef] px-6 flex items-center justify-between bg-[#fffcef]/10 backdrop-blur shrink-0 relative z-10">
              <div className="flex items-center gap-2 text-[#fffcef]">
                <AlertTriangle size={14} />
                <span className="text-xs font-bold uppercase tracking-[0.15em]">
                  {t('deleteAll')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef] hover:text-[#f0867b] transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <span className="text-sm leading-none font-bold">×</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 relative z-10">
              <div className="space-y-1">
                <h3 className="text-lg font-bold tracking-tight text-[#fffcef]">
                  {t('deleteAllConfirmTitle')}
                </h3>
                <p className="text-xs text-[#fffcef]/80 font-mono">
                  {itemCount} {itemCount === 1 ? t('entrySingle') : t('entriesCount')}
                </p>
              </div>

              <p className="text-sm text-[#fffcef]/90 leading-relaxed font-normal">
                {t('deleteAllConfirmDesc')}
              </p>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-3.5 border-t border-[#fffcef] bg-[#fffcef]/10 flex items-center justify-end gap-3 relative z-10">
              <button
                type="button"
                disabled={isDeleting}
                onClick={onClose}
                className={`px-4 py-2 border border-[#fffcef] bg-transparent text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] transition-colors active:scale-95 ${
                  isDeleting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#fffcef]/20'
                }`}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirm}
                className={`flex items-center gap-1.5 px-4 py-2 border border-[#fffcef] bg-[#fffcef] ${sectionActiveTextColor} text-xs font-bold uppercase tracking-[0.15em] transition-opacity active:scale-95 shadow-sm ${
                  isDeleting ? 'opacity-70 cursor-wait' : 'hover:bg-[#fffcef]/90'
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
