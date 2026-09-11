import React, { useState, useMemo } from 'react';
import { Manga, SortField } from '../types';
import { MangaCard } from './MangaCard';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from '../context/LanguageContext';
import { ChevronDown, ChevronUp, Layers } from 'lucide-react';

interface MangaGridProps {
  mangas: Manga[];
  sortField?: SortField;
  onEdit: (manga: Manga) => void;
  onDelete: (manga: Manga) => void;
  onSelect: (manga: Manga) => void;
  onOpenAddModal: () => void;
  onResetFilter?: () => void;
  isFiltered?: boolean;
  currentPage?: number;
  setCurrentPage?: (page: number | ((prev: number) => number)) => void;
  itemsPerPage?: number | 'all';
}

const CollapsibleGridSection: React.FC<{ 
  label: string; 
  count: number; 
  id: string; 
  isFirst: boolean;
  isLast: boolean;
  headerDelayMs: number;
  children: React.ReactNode;
}> = ({ label, count, id, headerDelayMs, children }) => {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <section 
      id={id} 
      className="scroll-mt-28"
    >
      {/* Section Header with Sketch-Style Line */}
      <div 
        className="stagger-item relative pb-4 sm:pb-6 mb-6 sm:mb-8 border-b border-neutral-300 dark:border-neutral-800"
        style={{ animationDelay: `${headerDelayMs}ms` }}
      >
        <div className="flex items-center sm:items-end justify-between gap-2 sm:gap-4">
          <div className="flex items-center sm:items-baseline gap-2.5 sm:gap-4 min-w-0">
            <h2 className="text-3xl sm:text-6xl md:text-7xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 truncate sm:overflow-visible">
              {label}
            </h2>
            <span className="h-6 sm:h-7 shrink-0 inline-flex items-center text-[10px] sm:text-xs uppercase font-semibold tracking-wider text-red-600 dark:text-red-500 bg-red-500/10 px-2 sm:px-2.5 rounded-none border border-red-500/20 whitespace-nowrap">
              {count} {count === 1 ? t('entrySingle') : t('entriesCount')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button 
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="h-6 sm:h-7 text-[11px] sm:text-xs uppercase tracking-wider font-semibold opacity-60 hover:opacity-100 hover:text-red-600 dark:hover:text-red-500 transition-all inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 rounded-none border border-neutral-300 dark:border-neutral-800 bg-white/50 dark:bg-neutral-900/50 whitespace-nowrap"
            >
              {isCollapsed ? (
                <><ChevronDown size={14} /> <span>{t('expand')}</span></>
              ) : (
                <><ChevronUp size={14} /> <span>{t('fold')}</span></>
              )}
            </button>
          </div>
        </div>
      </div>

      <motion.div
        initial={false}
        animate={{ 
          height: isCollapsed ? 0 : 'auto', 
          opacity: isCollapsed ? 0 : 1 
        }}
        transition={{ duration: 0.5, ease: [0.5, 0, 0.25, 1] }}
        className="overflow-hidden"
      >
        <div className="pt-2 pb-6">
          {children}
        </div>
      </motion.div>
    </section>
  );
};

export const MangaGrid = React.memo<MangaGridProps>(({
  mangas,
  sortField = 'score',
  onEdit,
  onDelete,
  onSelect,
  onOpenAddModal,
  onResetFilter,
  isFiltered = false,
  currentPage: propCurrentPage,
  setCurrentPage: propSetCurrentPage,
  itemsPerPage = 50 as number | 'all'
}) => {
  const { t } = useTranslation();
  const [internalPage, setInternalPage] = useState(1);
  const currentPage = propCurrentPage ?? internalPage;
  const setCurrentPage = propSetCurrentPage ?? setInternalPage;
  const totalPages = itemsPerPage === 'all' ? 1 : (Math.ceil(mangas.length / itemsPerPage) || 1);
  const startIndex = itemsPerPage === 'all' ? 0 : (currentPage - 1) * itemsPerPage;
  const currentMangas = itemsPerPage === 'all' ? mangas : mangas.slice(startIndex, startIndex + itemsPerPage);

  const groupedSections = useMemo(() => {
    const groupsMap = new Map<string, { label: string; mangas: Manga[] }>();
    currentMangas.forEach((manga) => {
      let key = '';
      let label = '';
      if (sortField === 'readingYear') {
        const year = manga.readingYear || 'Unknown';
        key = `section-year-${year}`;
        label = `${year}`;
      } else if (sortField === 'score') {
        const scoreInt = Math.round(manga.score || 0);
        key = `section-score-${scoreInt}`;
        label = `${scoreInt}`;
      } else if (sortField === 'volumes') {
        const vols = manga.volumes || 1;
        if (vols <= 5) key = 'section-vols-1-5', label = '1-5';
        else if (vols <= 10) key = 'section-vols-6-10', label = '6-10';
        else if (vols <= 20) key = 'section-vols-11-20', label = '11-20';
        else if (vols <= 30) key = 'section-vols-21-30', label = '21-30';
        else if (vols <= 40) key = 'section-vols-31-40', label = '31-40';
        else if (vols <= 50) key = 'section-vols-41-50', label = '41-50';
        else key = 'section-vols-50plus', label = '+50';
      } else if (sortField === 'title') {
        const firstLetter = (manga.title || '').trim().charAt(0).toUpperCase();
        const isAlpha = /[A-Z]/.test(firstLetter);
        const letter = isAlpha ? firstLetter : '#';
        key = `section-letter-${letter}`;
        label = letter;
      } else if (sortField === 'demography') {
        const demo = (manga.demography || 'Unknown').trim();
        key = `section-demo-${demo.toLowerCase()}`;
        label = demo.charAt(0).toUpperCase() + demo.slice(1).toLowerCase();
      } else if (sortField === 'publisher') {
        const rawPub = (manga.publisher || 'Unknown').trim();
        key = `section-pub-${rawPub.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
        if (rawPub === rawPub.toUpperCase() && rawPub.length > 3) {
          label = rawPub.charAt(0).toUpperCase() + rawPub.slice(1).toLowerCase();
        } else {
          label = rawPub.charAt(0).toUpperCase() + rawPub.slice(1);
        }
      } else {
        key = 'section-all';
        label = 'Archive';
      }

      if (!groupsMap.has(key)) {
        groupsMap.set(key, { label, mangas: [] });
      }
      groupsMap.get(key)!.mangas.push(manga);
    });

    return Array.from(groupsMap.entries()).map(([key, value]) => ({
      key,
      label: value.label,
      mangas: value.mangas
    }));
  }, [currentMangas, sortField]);

  if (mangas.length === 0) {
    return (
      <div className="flex flex-col py-24 border-b border-neutral-300 dark:border-neutral-800">
        <h3 className="text-3xl md:text-5xl font-bold tracking-tight mb-4 text-neutral-900 dark:text-neutral-100">
          {t('noRecordsFound')}
        </h3>
        <p className="text-xs font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-8">
          {isFiltered ? t('noEntriesFound') : t('noEntriesAdded')}
        </p>
        <div className="flex items-center gap-4">
          {isFiltered && onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold uppercase tracking-[0.15em] text-neutral-900 dark:text-white hover:border-red-600 hover:text-red-600 dark:hover:text-red-500 transition-colors"
            >
              {t('clearFilters')}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddModal}
            className="text-xs font-semibold uppercase tracking-widest text-red-600 dark:text-red-500 border-b border-red-600 dark:border-red-500 pb-1 hover:opacity-70 transition-opacity"
          >
            + {t('createFirstEntry')}
          </button>
        </div>
      </div>
    );
  }

  let globalCardIdx = 0;

  return (
    <motion.div 
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5, ease: [0.5, 0, 0.25, 1] } }}
      className="space-y-16 md:space-y-24"
    >
      {/* Grouped Sections with manga grid */}
      {groupedSections.map((section, idx) => {
        const headerIdx = globalCardIdx++;
        const headerDelayMs = Math.min((headerIdx % 30) * 100, 3000);

        return (
          <CollapsibleGridSection 
            key={section.key} 
            id={section.key} 
            label={section.label} 
            count={section.mangas.length}
            isFirst={idx === 0}
            isLast={idx === groupedSections.length - 1}
            headerDelayMs={headerDelayMs}
          >
          <div className="series-grid-container grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-5 gap-y-12 sm:gap-y-16">
            {section.mangas.map((manga) => {
              const cardIdx = globalCardIdx++;
              return (
                <MangaCard
                  key={manga.id}
                  manga={manga}
                  onSelect={onSelect}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  index={cardIdx}
                />
              );
            })}
          </div>
        </CollapsibleGridSection>
        );
      })}

      {/* Bottom Pagination for mobile or direct access */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-neutral-300 dark:border-neutral-800 pt-6 mt-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {t('page')} {currentPage} {t('of')} {totalPages}
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="text-xs font-bold uppercase tracking-wider hover:text-red-600 dark:hover:text-red-500 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              {t('previous')}
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="text-xs font-bold uppercase tracking-wider hover:text-red-600 dark:hover:text-red-500 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              {t('next')}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
});
