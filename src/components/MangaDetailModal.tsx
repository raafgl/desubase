import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga, MainView } from '../types';
import { X, Edit2, Trash2, Calendar, BookOpen, Layers, Bookmark } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { MangaCover } from './MangaCover';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ModalMeshBackground } from './ModalMeshBackground';

interface MangaDetailModalProps {
  manga: Manga | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (manga: Manga) => void;
  onDelete: (manga: Manga) => void;
  mainView?: MainView;
}

export const MangaDetailModal: React.FC<MangaDetailModalProps> = ({
  manga,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  mainView = 'database'
}) => {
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-10 bg-black/60 dark:bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            className="w-full max-w-5xl bg-transparent shadow-2xl relative my-auto border border-[#fffcef] rounded-none overflow-hidden flex flex-col max-h-[92vh] text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Header Bar */}
            <div className="relative z-10 h-12 border-b border-[#fffcef] px-6 sm:px-8 flex items-center justify-end bg-[#fffcef]/10 backdrop-blur-sm shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body Container */}
            <div className="relative z-10 flex-1 flex flex-col md:flex-row p-6 sm:p-8 md:p-10 gap-8 md:gap-12 overflow-y-auto" data-lenis-prevent>
              {/* Left Column: Typography & Metadata */}
              <div className="w-full md:w-3/5 flex flex-col justify-between">
                <div>
                  {/* Title & Score Row */}
                  <div className="space-y-3 mb-6">
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#fffcef] break-words leading-[1.05]">
                      {manga.title}
                    </h1>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1 border-b border-[#fffcef]/40 pb-4">
                      <p className="text-base sm:text-lg font-normal text-[#fffcef]/80">
                        {manga.authors}
                      </p>
                      
                      <div className={`flex items-center gap-1.5 px-3 py-1 bg-[#fffcef] ${sectionActiveTextColor} font-mono font-bold text-xs uppercase tracking-wider`}>
                        <span>★</span>
                        <span>{Math.round(manga.score || 0)} / 10</span>
                      </div>
                    </div>
                  </div>

                  {/* Metadata Matrix (Clean open layout, no individual boxed wrappers) */}
                  <div className="grid grid-cols-2 gap-y-6 gap-x-8 py-5 border-b border-[#fffcef]/40">
                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
                        {t('volumes')}
                      </span>
                      <span className="text-2xl font-bold tracking-tight text-[#fffcef] tabular-nums">
                        {manga.volumes}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
                        {t('readingYear')}
                      </span>
                      <span className="text-2xl font-bold tracking-tight text-[#fffcef] tabular-nums">
                        {manga.readingYear || '—'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
                        {t('demography')}
                      </span>
                      <span className="text-xl font-bold tracking-tight text-[#fffcef] capitalize">
                        {manga.demography || '—'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
                        {t('publisher')}
                      </span>
                      <span className="text-xl font-bold tracking-tight text-[#fffcef] truncate block">
                        {manga.publisher || '—'}
                      </span>
                    </div>
                  </div>

                  {/* Curator Notes */}
                  {manga.notes && (
                    <div className="mt-6 pt-2">
                      <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef] font-bold mb-2">
                        {t('curatorNotes')}
                      </span>
                      <p className="text-sm sm:text-base font-sans italic leading-relaxed text-[#fffcef]/90 border-l-2 border-[#fffcef] pl-4 py-1">
                        {manga.notes}
                      </p>
                    </div>
                  )}
                </div>

                {/* Left Action Triggers */}
                <div className="flex items-center gap-3 pt-6 mt-6 border-t border-[#fffcef]/40">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(manga);
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 border border-[#fffcef] bg-transparent text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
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
                    className="flex items-center gap-2 px-5 py-2.5 border border-[#fffcef] bg-[#fffcef]/15 text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/30 transition-colors active:scale-95"
                  >
                    <Trash2 size={13} />
                    <span>{t('delete')}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Cover Artwork & Frame */}
              <div className="w-full md:w-2/5 flex flex-col justify-between">
                <div className="w-full bg-[#fffcef]/10 aspect-[2/3] border border-[#fffcef] overflow-hidden shadow-inner flex items-center justify-center relative group">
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

                <div className="pt-6 border-t border-[#fffcef] mt-6 md:mt-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#fffcef] bg-transparent hover:bg-[#fffcef]/20 text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] transition-colors active:scale-95"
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
