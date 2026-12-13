import React, { useState, useMemo } from 'react';
import { Manga, SortField } from '../types';
import { ChevronDown, ChevronUp, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from '../context/LanguageContext';
import { MangaListItem } from './MangaListItem';
import { getMangaCategoryKeyAndLabel, getCategoryTotals } from '../utils/categoryUtils';

interface MangaListProps {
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

const CollapsibleListSection: React.FC<{ 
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
        className="stagger-item relative pb-4 sm:pb-6 mb-6 sm:mb-8 border-b border-[#fffcef]"
        style={{ animationDelay: `${headerDelayMs}ms` }}
      >
        <div className="flex items-center sm:items-end justify-between gap-2 sm:gap-4">
          <div className="flex items-center sm:items-baseline gap-2.5 sm:gap-4 min-w-0">
            <h2 className="text-3xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#fffcef] truncate sm:overflow-visible">
              {label}
            </h2>
            <span className="h-6 sm:h-7 shrink-0 inline-flex items-center text-[10px] sm:text-xs uppercase font-semibold tracking-wider text-[#fffcef] bg-[#fffcef]/15 px-2 sm:px-2.5 rounded-none border border-[#fffcef] whitespace-nowrap">
              {count} {count === 1 ? t('entrySingle') : t('entriesCount')}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button 
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="h-6 sm:h-7 text-[11px] sm:text-xs uppercase tracking-wider font-semibold text-[#fffcef] hover:bg-[#fffcef]/20 transition-all inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 rounded-none border border-[#fffcef] bg-transparent whitespace-nowrap"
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
        <div className="flex flex-col">
          {children}
        </div>
      </motion.div>
    </section>
  );
};

export const MangaList = React.memo<MangaListProps>(({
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
    // 1. Calculate total entries per category across the entire filtered manga list
    const totalsMap = getCategoryTotals(mangas, sortField);

    // 2. Group the items for the current page
    const groupsMap = new Map<string, { label: string; mangas: Manga[]; totalCount: number }>();
    currentMangas.forEach((manga) => {
      const { key, label } = getMangaCategoryKeyAndLabel(manga, sortField);

      if (!groupsMap.has(key)) {
        groupsMap.set(key, { 
          label, 
          mangas: [], 
          totalCount: totalsMap.get(key) || 0 
        });
      }
      groupsMap.get(key)!.mangas.push(manga);
    });

    return Array.from(groupsMap.entries()).map(([key, value]) => ({
      key,
      label: value.label,
      mangas: value.mangas,
      totalCount: value.totalCount
    }));
  }, [mangas, currentMangas, sortField]);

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

  let globalRowIdx = 0;

  const [isHoveringItem, setIsHoveringItem] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5, ease: [0.5, 0, 0.25, 1] } }}
      data-hovering={isHoveringItem ? 'true' : 'false'}
      onPointerOver={(e) => {
        if ((e.target as HTMLElement).closest('.series-list-item')) {
          if (!isHoveringItem) setIsHoveringItem(true);
        } else {
          if (isHoveringItem) setIsHoveringItem(false);
        }
      }}
      onPointerLeave={() => setIsHoveringItem(false)}
      className="series-view-root w-full space-y-16 md:space-y-24"
    >
      {groupedSections.map((section, idx) => {
        const headerIdx = globalRowIdx++;
        const headerDelayMs = Math.min((headerIdx % 30) * 100, 3000);

        return (
          <CollapsibleListSection 
            key={section.key} 
            id={section.key} 
            label={section.label} 
            count={section.totalCount}
            isFirst={idx === 0}
            isLast={idx === groupedSections.length - 1}
            headerDelayMs={headerDelayMs}
          >
          <div className="series-list-container flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800/80">
            {section.mangas.map((manga) => {
              const rowIdx = globalRowIdx++;
              const enterDelayMs = Math.min((rowIdx % 30) * 100, 3000);

              return (
                <MangaListItem
                  key={manga.id}
                  manga={manga}
                  onSelect={onSelect}
                  index={rowIdx}
                />
              );
            })}
          </div>
        </CollapsibleListSection>
        );
      })}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-12 border-t border-neutral-200 dark:border-neutral-800">
          <p className="text-xs font-medium uppercase tracking-[0.2em] opacity-50">
            {t('page')} {currentPage} {t('of')} {totalPages}
          </p>
          <div className="flex items-center gap-8">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="text-xs font-medium uppercase tracking-[0.2em] hover:opacity-50 disabled:opacity-20 transition-opacity"
            >
              {t('previous')}
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="text-xs font-medium uppercase tracking-[0.2em] hover:opacity-50 disabled:opacity-20 transition-opacity"
            >
              {t('next')}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
});

