import React, { useMemo, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SlidersHorizontal, LayoutGrid, LayoutList, X, ChevronDown, ArrowUp, ArrowDown, ArrowUpDown, Users, Library, Search } from 'lucide-react';
import { ViewMode, MangaFilter, SortField, Manga, GridColumns } from '../types';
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
  isFilterDisabled?: boolean;
  isViewModeDisabled?: boolean;
  showFilterInfo?: boolean;
  gridColumns?: GridColumns;
  onGridColumnsChange?: (cols: GridColumns) => void;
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
  filteredCount,
  isFilterDisabled = false,
  isViewModeDisabled = false,
  showFilterInfo = true,
  gridColumns = 5,
  onGridColumnsChange
}) => {
  const { t } = useTranslation();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleResetFilters = () => {
    onFilterChange({
      searchQuery: '',
      sortField: 'score',
      sortOrder: 'desc',
      selectedDemography: undefined,
      selectedPublisher: undefined
    });
  };

  const handleClearSearch = () => {
    onFilterChange({
      ...filter,
      searchQuery: ''
    });
    searchInputRef.current?.focus();
  };

  const hasActiveCustomFilters =
    Boolean(filter.searchQuery) ||
    filter.sortField !== 'score' ||
    filter.sortOrder !== 'desc' ||
    Boolean(filter.selectedDemography) ||
    Boolean(filter.selectedPublisher);

  const toggleDropdown = (id: string) => {
    setOpenDropdown(prev => prev === id ? null : id);
  };

  const currentSortLabel = t(SORT_FIELDS.find(f => f.id === filter.sortField)?.labelKey || 'score');
  
  return (
    <>
      {/* Mobile/Tablet Backdrop Overlay when drawer is expanded */}
      <AnimatePresence>
        {isExpanded && !isDesktop && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            onClick={onToggleExpand}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            aria-label={t('close')}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ 
          width: isDesktop ? (isExpanded ? 320 : 72) : 320,
          x: isDesktop ? 0 : (isExpanded ? 0 : -320)
        }}
        transition={{ ease: [0.5, 0, 0.25, 1], duration: 0.75 }}
        className="fixed top-0 left-0 h-screen z-50 border-r border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3] lg:bg-[#F5F5F3]/85 dark:bg-[#0C0C0C] lg:dark:bg-[#0C0C0C]/85 backdrop-blur-xl overflow-hidden flex flex-col shadow-2xl lg:shadow-none"
      >
        <div className="w-[320px] h-full flex flex-col shrink-0 relative">
          {/* 1. Filter Button */}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t('collapseMenu') || 'Collapse Menu' : t('expandMenu') || 'Expand Menu'}
            className={`w-[320px] h-[72px] flex items-center justify-between px-6 border-b border-neutral-300 dark:border-neutral-800 transition-all duration-500 shrink-0 outline-none ${
              isExpanded
                ? 'bg-red-600 dark:bg-red-500 text-white'
                : isFiltered
                  ? 'text-red-600 dark:text-red-500 hover:text-white hover:bg-red-600 dark:hover:bg-red-500'
                  : 'text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500'
            } ${isFilterDisabled ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}
          >
            <div className="flex items-center pl-0.5">
              <SlidersHorizontal size={20} strokeWidth={2} className="shrink-0" />
              <span className={`ml-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 ${isExpanded ? 'opacity-100' : 'opacity-0'}`}>
                {t('filter')}
              </span>
            </div>
            {isExpanded && (
              <X size={18} strokeWidth={2.2} className="shrink-0 opacity-80 hover:opacity-100" />
            )}
            {isFiltered && !isExpanded && (
              <span className="absolute top-4 left-12 w-1.5 h-1.5 rounded-none bg-red-600 dark:bg-red-500" />
            )}
          </button>

        {/* 2. View Mode Button */}
        <button
          type="button"
          onClick={() => onViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
          className={`w-[320px] h-[72px] flex items-center justify-start pl-[26px] border-b border-neutral-300 dark:border-neutral-800 text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500 transition-all duration-500 shrink-0 outline-none ${isViewModeDisabled ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}
        >
          {viewMode === 'grid' ? <LayoutGrid size={20} strokeWidth={2} className="shrink-0" /> : <LayoutList size={20} strokeWidth={2} className="shrink-0" />}
          <span className={`ml-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 ${isExpanded ? 'opacity-100' : 'opacity-0'}`}>
            {viewMode === 'grid' ? t('grid') : t('list')}
          </span>
        </button>

        {/* Content Area */}
        <div className="relative flex-1 w-full overflow-hidden">
          {/* Collapsed State: FLTR & INDEX */}
          <motion.div
            animate={{ opacity: isExpanded ? 0 : 1 }}
            transition={{ duration: 0.2 }}
            className={`absolute inset-y-0 left-0 w-[72px] flex flex-col items-center py-4 ${isExpanded ? 'pointer-events-none' : ''}`}
          >
            <AnimatePresence>
              {showFilterInfo && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isFilterDisabled ? 0.3 : 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.5, ease: [0.5, 0, 0.25, 1] } }}
                  transition={{ duration: 0.5, ease: [0.5, 0, 0.25, 1] }}
                  className={`flex flex-col w-full h-full items-center ${isFilterDisabled ? 'pointer-events-none' : ''}`}
                >
                  {isFiltered && (
                    <div className="flex flex-col items-center mb-2 w-full px-2 border-b border-neutral-300 dark:border-neutral-800 pb-2 shrink-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500 mb-1">FLTR</span>
                      {onResetFilter && (
                        <button 
                          onClick={onResetFilter} 
                          className="hover:opacity-75 p-1 border border-red-600/30 dark:border-red-500/30 text-red-600 dark:text-red-500"
                          aria-label={t('clearFilters') || 'Clear Filters'}
                          title={t('clearFilters') || 'Clear Filters'}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  )}
                  
                  {segments && segments.length > 0 && (
                    <div className="flex flex-col w-full px-1 flex-1 min-h-0 h-full">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-900 dark:text-white mb-2 text-center truncate shrink-0">
                        {sortField === 'title' ? 'A-Z' : sortField === 'score' ? 'SCR' : sortField === 'readingYear' ? 'YR' : sortField === 'volumes' ? 'VOL' : sortField === 'publisher' ? 'PUB' : sortField === 'demography' ? 'DEM' : 'IDX'}
                      </div>
                      <div className="flex-1 min-h-0 flex flex-col space-y-0.5 overflow-y-auto no-scrollbar" data-lenis-prevent>
                        {segments.map(seg => {
                          const isActive = activeSegmentKey === seg.key;
                          return (
                            <button
                              key={seg.key}
                              type="button"
                              onClick={() => onSegmentClick && onSegmentClick(seg)}
                              className={`group flex items-center justify-center py-1.5 px-1 rounded-none text-xs tracking-tight transition-colors text-center w-full bg-transparent shrink-0 ${
                                isActive
                                  ? 'text-red-600 dark:text-red-500 font-bold'
                                  : 'text-neutral-600 dark:text-neutral-400 font-medium hover:text-red-600 dark:hover:text-red-500'
                              }`}
                              title={`${seg.label} (${seg.count})`}
                            >
                              <span className="tabular-nums font-mono text-[11px] text-center truncate w-full">
                                {seg.label}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Expanded State: Filters */}
          <motion.div
            animate={{ opacity: isExpanded ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className={`absolute inset-0 w-[320px] p-0 flex flex-col overflow-y-auto no-scrollbar ${!isExpanded ? 'pointer-events-none' : ''}`}
            data-lenis-prevent
          >
            <div className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-neutral-900 dark:text-white border-b border-neutral-300 dark:border-neutral-800 shrink-0 flex justify-between items-center">
              <span>{t('filter')}</span>
              {hasActiveCustomFilters && (
                <button onClick={handleResetFilters} className="text-red-600 dark:text-red-500 hover:underline">
                  {t('clearFilters')}
                </button>
              )}
            </div>

            {/* Quick Keyword Search with Clear Button */}
            <div className="p-4 border-b border-neutral-300 dark:border-neutral-800 shrink-0 bg-white/30 dark:bg-neutral-900/30">
              <div className="relative w-full flex items-center">
                <Search size={14} className="absolute left-3 text-neutral-400 dark:text-neutral-500 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={filter.searchQuery || ''}
                  onChange={(e) => onFilterChange({ ...filter, searchQuery: e.target.value })}
                  placeholder={t('searchPlaceholder')}
                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 pl-8 pr-8 py-2 text-xs text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 rounded-none focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors font-sans"
                />
                {filter.searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-2.5 p-1 text-neutral-400 hover:text-red-600 dark:hover:text-red-500 transition-colors active:scale-95"
                    title={t('clear')}
                    aria-label={t('clear')}
                  >
                    <X size={13} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>

            {/* Grid Columns Switcher (5 - 8 cols) when in grid mode */}
            {viewMode === 'grid' && onGridColumnsChange && (
              <div className="p-4 border-b border-neutral-300 dark:border-neutral-800 shrink-0 bg-white/20 dark:bg-neutral-900/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <LayoutGrid size={13} className="text-red-600 dark:text-red-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                      {t('gridColumns')}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-red-600 dark:text-red-400">
                    {gridColumns} {t('itemsPerRow')}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {([5, 6, 7, 8] as GridColumns[]).map((cols) => (
                    <button
                      key={cols}
                      type="button"
                      onClick={() => onGridColumnsChange(cols)}
                      className={`py-1.5 border text-xs font-mono font-bold uppercase tracking-wider transition-colors flex items-center justify-center ${
                        gridColumns === cols
                          ? 'bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 border-red-600 dark:border-red-500'
                          : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                      }`}
                    >
                      {cols}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col flex-1">
              {/* Accordion: Sort By */}
              <button
                onClick={() => toggleDropdown('sort')}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none"
              >
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0">
                  <ArrowUpDown size={20} strokeWidth={1.5} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('sortBy')}</div>
                  <div className={`text-[11px] truncate ${filter.sortField !== 'score' || filter.sortOrder !== 'desc' ? 'text-neutral-900 dark:text-white font-medium' : 'text-neutral-500 dark:text-neutral-400'}`}>
                    {currentSortLabel}
                  </div>
                </div>
                <ChevronDown size={16} className={`shrink-0 text-neutral-500 transition-transform ${openDropdown === 'sort' ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {openDropdown === 'sort' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-neutral-50/50 dark:bg-neutral-900/50"
                  >
                    <div className="px-6 py-2 border-y border-neutral-200 dark:border-neutral-800/50 flex justify-end">
                      <button 
                        onClick={() => onFilterChange({...filter, sortOrder: filter.sortOrder === 'asc' ? 'desc' : 'asc'})}
                        className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500 flex items-center gap-1 hover:underline"
                      >
                        {filter.sortOrder === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                        {filter.sortOrder === 'asc' ? 'ASC' : 'DESC'}
                      </button>
                    </div>
                    {SORT_FIELDS.map(f => (
                      <button
                        key={f.id}
                        onClick={() => { onFilterChange({...filter, sortField: f.id}); setOpenDropdown(null); }}
                        className={`w-full text-left pl-[60px] pr-6 py-3 text-sm transition-colors ${filter.sortField === f.id ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500 font-semibold' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}`}
                      >
                        <span className="text-xs">{t(f.labelKey)}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="w-full h-px bg-neutral-300 dark:bg-neutral-800 shrink-0" />

              {/* Accordion: Demography */}
              <button
                onClick={() => toggleDropdown('demography')}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none"
              >
                <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0">
                  <Users size={20} strokeWidth={1.5} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('demography')}</div>
                  <div className={`text-[11px] truncate ${filter.selectedDemography ? 'text-neutral-900 dark:text-white font-medium' : 'text-neutral-500 dark:text-neutral-400'}`}>
                    {filter.selectedDemography || t('allDemographies')}
                  </div>
                </div>
                <ChevronDown size={16} className={`shrink-0 text-neutral-500 transition-transform ${openDropdown === 'demography' ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {openDropdown === 'demography' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-neutral-50/50 dark:bg-neutral-900/50 border-t border-neutral-200 dark:border-neutral-800/50"
                  >
                    <button
                      onClick={() => { onFilterChange({...filter, selectedDemography: undefined}); setOpenDropdown(null); }}
                      className={`w-full text-left pl-[60px] pr-6 py-3 text-sm transition-colors ${!filter.selectedDemography ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500 font-semibold' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}`}
                    >
                      <span className="text-xs">{t('allDemographies')}</span>
                    </button>
                    {DEMOGRAPHIES.map(d => (
                      <button
                        key={d}
                        onClick={() => { onFilterChange({...filter, selectedDemography: d}); setOpenDropdown(null); }}
                        className={`w-full text-left pl-[60px] pr-6 py-3 text-sm transition-colors ${filter.selectedDemography === d ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500 font-semibold' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}`}
                      >
                        <span className="text-xs">{d}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {availablePublishers.length > 0 && (
                <>
                  <div className="w-full h-px bg-neutral-300 dark:bg-neutral-800 shrink-0" />
                  
                  {/* Accordion: Publisher */}
                  <button
                    onClick={() => toggleDropdown('publisher')}
                    className="w-full flex items-center gap-4 px-6 py-4 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none"
                  >
                    <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors shrink-0">
                      <Library size={20} strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">{t('publisher')}</div>
                      <div className={`text-[11px] truncate ${filter.selectedPublisher ? 'text-neutral-900 dark:text-white font-medium' : 'text-neutral-500 dark:text-neutral-400'}`}>
                        {filter.selectedPublisher ? filter.selectedPublisher.slice(0, 4).toUpperCase() : t('allPublishers')}
                      </div>
                    </div>
                    <ChevronDown size={16} className={`shrink-0 text-neutral-500 transition-transform ${openDropdown === 'publisher' ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {openDropdown === 'publisher' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden bg-neutral-50/50 dark:bg-neutral-900/50 border-t border-neutral-200 dark:border-neutral-800/50"
                      >
                        <button
                          onClick={() => { onFilterChange({...filter, selectedPublisher: undefined}); setOpenDropdown(null); }}
                          className={`w-full text-left pl-[60px] pr-6 py-3 text-sm transition-colors ${!filter.selectedPublisher ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500 font-bold' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}`}
                        >
                          <span className="text-xs">{t('allPublishers')}</span>
                        </button>
                        {availablePublishers.map(p => (
                          <button
                            key={p}
                            onClick={() => { onFilterChange({...filter, selectedPublisher: p}); setOpenDropdown(null); }}
                            className={`w-full text-left pl-[60px] pr-6 py-3 text-sm transition-colors flex items-center justify-between ${filter.selectedPublisher === p ? 'bg-neutral-200 dark:bg-neutral-800 text-red-600 dark:text-red-500 font-bold' : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-900 dark:text-white'}`}
                          >
                            <span className="text-xs font-semibold">{p}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
      </motion.aside>
    </>
  );
};
