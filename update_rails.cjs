const fs = require('fs');

const leftContent = `import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SlidersHorizontal, LayoutGrid, LayoutList, X, ChevronDown, ArrowUp, ArrowDown } from 'lucide-react';
import { ViewMode, MangaFilter, SortField, Manga } from '../types';
import { Segment } from './QuickNavSidebar';
import { useTranslation } from '../context/LanguageContext';

interface LeftRailControlsProps {
  isExpanded: boolean;
  onToggleExpand: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  filter: MangaFilter;
  onFilterChange: (filter: MangaFilter) => void;
  onResetFilter: () => void;
  segments?: Segment[];
  sortField?: SortField;
  onSegmentClick?: (segment: Segment) => void;
  activeSegmentKey?: string | null;
  mangas: Manga[];
  filteredCount: number;
}

const SORT_FIELDS: { id: SortField; labelKey: string }[] = [
  { id: 'score', labelKey: 'score' },
  { id: 'title', labelKey: 'title' },
  { id: 'readingYear', labelKey: 'readingYear' },
  { id: 'volumes', labelKey: 'volumes' },
  { id: 'demography', labelKey: 'demography' },
  { id: 'publisher', labelKey: 'publisher' }
];

const DEMOGRAPHIES = ['Shonen', 'Seinen', 'Shojo', 'Josei', 'Kodomo'];

export const LeftRailControls: React.FC<LeftRailControlsProps> = ({
  isExpanded,
  onToggleExpand,
  viewMode,
  onViewModeChange,
  filter,
  onFilterChange,
  onResetFilter,
  segments = [],
  sortField = 'score',
  onSegmentClick,
  activeSegmentKey,
  mangas,
  filteredCount
}) => {
  const { t } = useTranslation();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const isFiltered = Boolean(
    filter.searchQuery ||
    filter.selectedDemography ||
    filter.selectedPublisher
  );

  const availablePublishers = useMemo(() => {
    const set = new Set<string>();
    mangas.forEach(m => {
      if (m.publisher && m.publisher.trim()) {
        set.add(m.publisher.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [mangas]);

  const handleResetFilters = () => {
    onFilterChange({
      searchQuery: filter.searchQuery,
      sortField: 'score',
      sortOrder: 'desc'
    });
  };

  const hasActiveCustomFilters =
    filter.sortField !== 'score' ||
    filter.sortOrder !== 'desc' ||
    filter.selectedDemography ||
    filter.selectedPublisher;

  const toggleDropdown = (id: string) => {
    setOpenDropdown(prev => prev === id ? null : id);
  };

  const currentSortLabel = t(SORT_FIELDS.find(f => f.id === filter.sortField)?.labelKey || 'score');
  
  return (
    <motion.aside
      initial={false}
      animate={{ width: isExpanded ? 320 : 72 }}
      transition={{ ease: "easeInOut", duration: 0.35 }}
      className="fixed top-0 left-0 h-screen z-50 border-r border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3]/85 dark:bg-[#0C0C0C]/85 backdrop-blur-xl overflow-hidden flex flex-col"
    >
      <div className="w-[320px] h-full flex flex-col shrink-0 relative">
        {/* 1. Filter Button */}
        <button
          type="button"
          onClick={onToggleExpand}
          className={\`w-[320px] h-[72px] flex items-center justify-start pl-[26px] border-b border-neutral-300 dark:border-neutral-800 transition-colors duration-200 shrink-0 outline-none \${
            isExpanded
              ? 'bg-red-600 dark:bg-red-500 text-white'
              : isFiltered
                ? 'text-red-600 dark:text-red-500 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50'
                : 'text-neutral-900 dark:text-white hover:text-red-600 dark:hover:text-red-500 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50'
          }\`}
        >
          <SlidersHorizontal size={20} strokeWidth={2} className="shrink-0" />
          <span className={\`ml-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 \${isExpanded ? 'opacity-100' : 'opacity-0'}\`}>
            {t('filter')}
          </span>
          {isFiltered && !isExpanded && (
            <span className="absolute top-4 left-12 w-1.5 h-1.5 rounded-none bg-red-600 dark:bg-red-500" />
          )}
        </button>

        {/* 2. View Mode Button */}
        <button
          type="button"
          onClick={() => onViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
          className="w-[320px] h-[72px] flex items-center justify-start pl-[26px] border-b border-neutral-300 dark:border-neutral-800 text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500 transition-colors duration-200 shrink-0 outline-none"
        >
          {viewMode === 'grid' ? <LayoutGrid size={20} strokeWidth={2} className="shrink-0" /> : <LayoutList size={20} strokeWidth={2} className="shrink-0" />}
          <span className={\`ml-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 \${isExpanded ? 'opacity-100' : 'opacity-0'}\`}>
            {viewMode === 'grid' ? t('grid') : t('list')}
          </span>
        </button>

        {/* Content Area */}
        <div className="relative flex-1 w-full overflow-hidden">
          {/* Collapsed State: FLTR & INDEX */}
          <motion.div
            animate={{ opacity: isExpanded ? 0 : 1 }}
            transition={{ duration: 0.2 }}
            className={\`absolute inset-y-0 left-0 w-[72px] flex flex-col items-center py-4 \${isExpanded ? 'pointer-events-none' : ''}\`}
          >
            {isFiltered && (
              <div className="flex flex-col items-center mb-6 w-full px-2 border-b border-neutral-300 dark:border-neutral-800 pb-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500 mb-1.5">FLTR</span>
                {onResetFilter && (
                  <button onClick={onResetFilter} className="hover:opacity-75 p-1.5 border border-red-600/30 dark:border-red-500/30 text-red-600 dark:text-red-500">
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
            
            {segments && segments.length > 0 && (
              <div className="flex flex-col w-full px-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-2 text-center truncate">
                  {sortField === 'score' ? 'SCR' : sortField === 'readingYear' ? 'YR' : 'IDX'}
                </div>
                <div className="flex flex-col space-y-0.5 max-h-[50vh] overflow-y-auto no-scrollbar" data-lenis-prevent>
                  {segments.map(seg => {
                    const isActive = activeSegmentKey === seg.key;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onClick={() => onSegmentClick && onSegmentClick(seg)}
                        className={\`group flex flex-col items-center py-1.5 px-1 rounded-none text-xs font-semibold tracking-tight transition-all text-center w-full \${
                          isActive
                            ? 'bg-red-600 dark:bg-red-500 text-white'
                            : 'text-neutral-600 dark:text-neutral-400 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white bg-transparent'
                        }\`}
                        title={\`\${seg.label} (\${seg.count})\`}
                      >
                        <span className="truncate w-full">{seg.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </motion.div>

          {/* Expanded State: Filters */}
          <motion.div
            animate={{ opacity: isExpanded ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className={\`absolute inset-0 w-[320px] p-6 flex flex-col space-y-6 overflow-y-auto \${!isExpanded ? 'pointer-events-none' : ''}\`}
            data-lenis-prevent
          >
            <div className="flex items-center justify-between border-b border-neutral-300 dark:border-neutral-800 pb-3">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-neutral-900 dark:text-white">{t('filter')}</h3>
              {hasActiveCustomFilters && (
                <button onClick={handleResetFilters} className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500 hover:underline">
                  {t('clearFilters')}
                </button>
              )}
            </div>

            {/* Accordion: Sort By */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">{t('sortBy')}</label>
                <button 
                  onClick={() => onFilterChange({...filter, sortOrder: filter.sortOrder === 'asc' ? 'desc' : 'asc'})}
                  className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500 flex items-center gap-1 hover:underline"
                >
                  {filter.sortOrder === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                  {filter.sortOrder === 'asc' ? 'ASC' : 'DESC'}
                </button>
              </div>
              <button
                onClick={() => toggleDropdown('sort')}
                className="w-full px-4 py-3 rounded-none bg-transparent border border-neutral-300 dark:border-neutral-800 text-sm font-medium text-neutral-900 dark:text-white flex justify-between items-center outline-none hover:bg-neutral-100/50 dark:hover:bg-neutral-800/50 transition-colors"
              >
                <span>{currentSortLabel}</span>
                <ChevronDown size={16} className={\`transition-transform \${openDropdown === 'sort' ? 'rotate-180' : ''}\`} />
              </button>
              <AnimatePresence>
                {openDropdown === 'sort' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border border-t-0 border-neutral-300 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50"
                  >
                    {SORT_FIELDS.map(f => (
                      <button
                        key={f.id}
                        onClick={() => { onFilterChange({...filter, sortField: f.id}); setOpenDropdown(null); }}
                        className={\`w-full text-left px-4 py-2.5 text-sm transition-colors \${filter.sortField === f.id ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}\`}
                      >
                        {t(f.labelKey)}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Accordion: Demography */}
            <div className="flex flex-col">
              <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-2">{t('demography')}</label>
              <button
                onClick={() => toggleDropdown('demography')}
                className="w-full px-4 py-3 rounded-none bg-transparent border border-neutral-300 dark:border-neutral-800 text-sm font-medium text-neutral-900 dark:text-white flex justify-between items-center outline-none hover:bg-neutral-100/50 dark:hover:bg-neutral-800/50 transition-colors"
              >
                <span>{filter.selectedDemography || t('allDemographies')}</span>
                <ChevronDown size={16} className={\`transition-transform \${openDropdown === 'demography' ? 'rotate-180' : ''}\`} />
              </button>
              <AnimatePresence>
                {openDropdown === 'demography' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border border-t-0 border-neutral-300 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50"
                  >
                    <button
                      onClick={() => { onFilterChange({...filter, selectedDemography: undefined}); setOpenDropdown(null); }}
                      className={\`w-full text-left px-4 py-2.5 text-sm transition-colors \${!filter.selectedDemography ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}\`}
                    >
                      {t('allDemographies')}
                    </button>
                    {DEMOGRAPHIES.map(d => (
                      <button
                        key={d}
                        onClick={() => { onFilterChange({...filter, selectedDemography: d}); setOpenDropdown(null); }}
                        className={\`w-full text-left px-4 py-2.5 text-sm transition-colors \${filter.selectedDemography === d ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}\`}
                      >
                        {d}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Accordion: Publisher */}
            {availablePublishers.length > 0 && (
              <div className="flex flex-col">
                <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-2">{t('publisher')}</label>
                <button
                  onClick={() => toggleDropdown('publisher')}
                  className="w-full px-4 py-3 rounded-none bg-transparent border border-neutral-300 dark:border-neutral-800 text-sm font-medium text-neutral-900 dark:text-white flex justify-between items-center outline-none hover:bg-neutral-100/50 dark:hover:bg-neutral-800/50 transition-colors"
                >
                  <span className="truncate pr-4">{filter.selectedPublisher || t('allPublishers')}</span>
                  <ChevronDown size={16} className={\`shrink-0 transition-transform \${openDropdown === 'publisher' ? 'rotate-180' : ''}\`} />
                </button>
                <AnimatePresence>
                  {openDropdown === 'publisher' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border border-t-0 border-neutral-300 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50"
                    >
                      <button
                        onClick={() => { onFilterChange({...filter, selectedPublisher: undefined}); setOpenDropdown(null); }}
                        className={\`w-full text-left px-4 py-2.5 text-sm transition-colors \${!filter.selectedPublisher ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}\`}
                      >
                        {t('allPublishers')}
                      </button>
                      {availablePublishers.map(p => (
                        <button
                          key={p}
                          onClick={() => { onFilterChange({...filter, selectedPublisher: p}); setOpenDropdown(null); }}
                          className={\`w-full text-left px-4 py-2.5 text-sm transition-colors \${filter.selectedPublisher === p ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}\`}
                        >
                          {p}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </motion.aside>
  );
};
`;

const rightContent = `import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Save, Menu, ChevronLeft, ChevronRight, X, Download, Upload, Database, BarChart3, Palette, Trash2, Sparkles } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';

interface RightRailControlsProps {
  isExpanded: boolean;
  onToggleExpand: () => void;
  onForceSave: () => void;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  onOpenExport: () => void;
  onOpenImport: () => void;
  onOpenBackup: () => void;
  onOpenStats: () => void;
  onOpenStyle: () => void;
  onOpenDeleteAll: () => void;
  accentColor: string;
}

export const RightRailControls: React.FC<RightRailControlsProps> = ({
  isExpanded,
  onToggleExpand,
  onForceSave,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  onOpenExport,
  onOpenImport,
  onOpenBackup,
  onOpenStats,
  onOpenStyle,
  onOpenDeleteAll,
  accentColor
}) => {
  const { t } = useTranslation();

  const handleAction = (callback: () => void) => {
    callback();
    onToggleExpand();
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: isExpanded ? 320 : 72 }}
      transition={{ ease: "easeInOut", duration: 0.35 }}
      className="fixed top-0 right-0 h-screen z-50 border-l border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3]/85 dark:bg-[#0C0C0C]/85 backdrop-blur-xl overflow-hidden flex flex-col"
    >
      <div className="w-[320px] h-full flex flex-col shrink-0 absolute right-0">
        
        {/* 1. Menu Button FIRST */}
        <button
          type="button"
          onClick={onToggleExpand}
          className={\`w-[320px] h-[72px] flex flex-row-reverse items-center justify-start pr-[26px] border-b border-neutral-300 dark:border-neutral-800 transition-colors duration-200 shrink-0 outline-none \${
            isExpanded
              ? 'bg-red-600 dark:bg-red-500 text-white'
              : 'text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500'
          }\`}
        >
          <Menu size={20} strokeWidth={2} className="shrink-0" />
          <span className={\`mr-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 \${isExpanded ? 'opacity-100' : 'opacity-0'}\`}>
            {t('menu')}
          </span>
        </button>

        {/* 2. Save Button SECOND */}
        <button
          type="button"
          onClick={onForceSave}
          className="w-[320px] h-[72px] flex flex-row-reverse items-center justify-start pr-[26px] border-b border-neutral-300 dark:border-neutral-800 text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500 transition-colors duration-200 shrink-0 outline-none"
        >
          <Save size={20} strokeWidth={2} className="shrink-0" />
          <span className={\`mr-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 \${isExpanded ? 'opacity-100' : 'opacity-0'}\`}>
            {t('save')}
          </span>
        </button>

        {/* Content Area */}
        <div className="relative flex-1 w-full overflow-hidden">
          
          {/* Collapsed State: PAGES */}
          <motion.div
            animate={{ opacity: isExpanded ? 0 : 1 }}
            transition={{ duration: 0.2 }}
            className={\`absolute inset-y-0 right-0 w-[72px] flex flex-col items-center py-4 \${isExpanded ? 'pointer-events-none' : ''}\`}
          >
            {totalPages > 0 && (
              <div className="flex flex-col w-full px-1 h-full">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-2 text-center truncate">
                  PAGES
                </div>
                
                <div className="flex flex-col space-y-0.5 flex-1 overflow-y-auto no-scrollbar" data-lenis-prevent>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const isCurrent = currentPage === pageNum;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => onPageChange && onPageChange(pageNum)}
                        className={\`group flex items-center justify-center py-1.5 px-1 rounded-none text-xs font-semibold tracking-tight transition-all text-center w-full \${
                          isCurrent
                            ? 'bg-red-600 dark:bg-red-500 text-white'
                            : 'text-neutral-600 dark:text-neutral-400 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white bg-transparent'
                        }\`}
                      >
                        <span className="tabular-nums font-mono text-[11px] text-center w-full">
                          {pageNum}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-col items-center w-full border-t border-neutral-300 dark:border-neutral-800 mt-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPageChange && onPageChange(Math.max(currentPage - 1, 1))}
                      disabled={currentPage === 1}
                      className="w-full flex justify-center py-3 rounded-none bg-transparent hover:bg-red-600 dark:hover:bg-red-500 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors text-neutral-900 dark:text-white border-b border-neutral-300 dark:border-neutral-800"
                      title={t('previous')}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPageChange && onPageChange(Math.min(currentPage + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="w-full flex justify-center py-3 rounded-none bg-transparent hover:bg-red-600 dark:hover:bg-red-500 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors text-neutral-900 dark:text-white"
                      title={t('next')}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>

          {/* Expanded State: Menu Options */}
          <motion.div
            animate={{ opacity: isExpanded ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className={\`absolute inset-0 w-[320px] p-0 flex flex-col overflow-y-auto no-scrollbar \${!isExpanded ? 'pointer-events-none' : ''}\`}
            data-lenis-prevent
          >
            <div className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-neutral-500 border-b border-neutral-300 dark:border-neutral-800 shrink-0">
              {t('systemAndPreferences')}
            </div>
            
            <div className="flex flex-col flex-1">
              <button onClick={() => handleAction(onOpenExport)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0"><Download size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('exportData')}</div>
                  <div className="text-[11px] text-neutral-500 truncate">{t('downloadJson')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenImport)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0"><Upload size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('importData')}</div>
                  <div className="text-[11px] text-neutral-500 truncate">{t('uploadJson')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenBackup)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0"><Database size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('manageBackups')}</div>
                  <div className="text-[11px] text-neutral-500 truncate">{t('createRestoreBackups')}</div>
                </div>
              </button>

              <div className="w-full h-px bg-neutral-300 dark:bg-neutral-800 my-2 shrink-0" />
              
              <button onClick={() => handleAction(onOpenStats)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0"><BarChart3 size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('collectionStats')}</div>
                  <div className="text-[11px] text-neutral-500 truncate">{t('viewAnalytics')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenStyle)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0"><Palette size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('styleAndTheme')}</div>
                  <div className="text-[11px] text-neutral-500 truncate">{t('customizeAppearance')}</div>
                </div>
              </button>
              
              <div className="w-full h-px bg-neutral-300 dark:bg-neutral-800 my-2 shrink-0" />
              
              <button onClick={() => handleAction(onOpenDeleteAll)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left group border-none outline-none">
                <div className="text-red-500 group-hover:text-red-600 transition-colors shrink-0"><Trash2 size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-red-600 dark:text-red-500 truncate">{t('deleteAll')}</div>
                  <div className="text-[11px] text-red-500/70 truncate">{t('dangerZone')}</div>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.aside>
  );
};
`

fs.writeFileSync('src/components/LeftRailControls.tsx', leftContent);
fs.writeFileSync('src/components/RightRailControls.tsx', rightContent);
