import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga } from '../types';
import { X, Edit2, Trash2, Calendar, BookOpen, Layers, Bookmark } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { MangaCover } from './MangaCover';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface MangaDetailModalProps {
  manga: Manga | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (manga: Manga) => void;
  onDelete: (manga: Manga) => void;
}

export const MangaDetailModal: React.FC<MangaDetailModalProps> = ({
  manga,
  isOpen,
  onClose,
  onEdit,
  onDelete
}) => {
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-10 bg-black/60 dark:bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            className="w-full max-w-5xl bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl relative my-auto border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 sm:px-8 flex items-center justify-end bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body Container */}
            <div className="flex-1 flex flex-col md:flex-row p-6 sm:p-8 md:p-10 gap-8 md:gap-12 overflow-y-auto" data-lenis-prevent>
              {/* Left Column: Typography & Metadata */}
              <div className="w-full md:w-3/5 flex flex-col justify-between">
                <div>
                  {/* Title & Score Row */}
                  <div className="space-y-3 mb-6">
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 uppercase break-words leading-[1.05]">
                      {manga.title}
                    </h1>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1 border-b border-neutral-300/70 dark:border-neutral-800 pb-4">
                      <p className="text-base sm:text-lg font-normal text-neutral-600 dark:text-neutral-400">
                        {manga.authors}
                      </p>
                      
                      <div className="flex items-center gap-1.5 px-3 py-1 bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 font-mono font-bold text-xs uppercase tracking-wider">
                        <span>★</span>
                        <span>{Math.round(manga.score || 0)} / 10</span>
                      </div>
                    </div>
                  </div>

                  {/* Metadata Matrix (Clean open layout, no individual boxed wrappers) */}
                  <div className="grid grid-cols-2 gap-y-6 gap-x-8 py-5 border-b border-neutral-300/70 dark:border-neutral-800">
                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
                        {t('volumes')}
                      </span>
                      <span className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 tabular-nums">
                        {manga.volumes}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
                        {t('readingYear')}
                      </span>
                      <span className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 tabular-nums">
                        {manga.readingYear || '—'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
                        {t('demography')}
                      </span>
                      <span className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 capitalize">
                        {manga.demography || '—'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
                        {t('publisher')}
                      </span>
                      <span className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 truncate block">
                        {manga.publisher || '—'}
                      </span>
                    </div>
                  </div>

                  {/* Curator Notes */}
                  {manga.notes && (
                    <div className="mt-6 pt-2">
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-red-600 dark:text-red-500 font-semibold mb-2">
                        {t('curatorNotes')}
                      </span>
                      <p className="text-sm sm:text-base font-serif italic leading-relaxed text-neutral-800 dark:text-neutral-200 border-l-2 border-red-600/70 dark:border-red-500/70 pl-4 py-1">
                        {manga.notes}
                      </p>
                    </div>
                  )}
                </div>

                {/* Left Action Triggers */}
                <div className="flex items-center gap-3 pt-6 mt-6 border-t border-neutral-300/70 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(manga);
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white text-xs font-semibold uppercase tracking-[0.15em] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                  >
                    <Edit2 size={13} />
                    <span>{t('edit')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onDelete(manga);
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-semibold uppercase tracking-[0.15em] hover:bg-red-500/20 transition-colors active:scale-95"
                  >
                    <Trash2 size={13} />
                    <span>{t('delete')}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Cover Artwork & Frame */}
              <div className="w-full md:w-2/5 flex flex-col justify-between">
                <div className="w-full bg-[#EBEBE9] dark:bg-[#161616] aspect-[2/3] border border-neutral-300 dark:border-neutral-800 overflow-hidden shadow-inner flex items-center justify-center relative group">
                  <MangaCover
                    src={manga.coverImage}
                    alt={manga.title}
                    title={manga.title}
                    authors={manga.authors}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4 pointer-events-none">
                    <span className="text-[10px] font-mono text-white/90 uppercase tracking-widest">
                      {manga.demography} // {manga.volumes} {t('volumes')}
                    </span>
                  </div>
                </div>

                <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 mt-6 md:mt-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full flex items-center justify-center gap-2 py-2.5 border border-neutral-300 dark:border-neutral-700 bg-neutral-200/80 dark:bg-neutral-800/80 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-semibold uppercase tracking-[0.15em] transition-colors active:scale-95"
                  >
                    <X size={14} />
                    <span>{t('close')}</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
