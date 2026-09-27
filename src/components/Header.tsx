import React from 'react';
import { motion } from 'motion/react';
import { useTranslation } from '../context/LanguageContext';
import {
  SlidersHorizontal,
  LayoutGrid,
  LayoutList,
  Plus,
  Database,
  Search,
  Save,
  Menu
} from 'lucide-react';
import { MainView, ViewMode, MangaFilter, GridColumns } from '../types';

interface HeaderProps {
  mainView: MainView;
  onMainViewChange: (view: MainView) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenFilterDrawer: () => void;
  onOpenMenuDrawer: () => void;
  onForceSave: () => void;
  filter: MangaFilter;
  filteredCount: number;
  totalCount: number;
  gridColumns?: GridColumns;
  onGridColumnsChange?: (cols: GridColumns) => void;
}

export const Header: React.FC<HeaderProps> = ({
  mainView,
  onMainViewChange,
  viewMode,
  onViewModeChange,
  onOpenFilterDrawer,
  onOpenMenuDrawer,
  onForceSave,
  filter,
  filteredCount,
  totalCount,
  gridColumns = 5,
  onGridColumnsChange
}) => {
  const { t } = useTranslation();

  const isFiltered = Boolean(
    filter.sortField !== 'score' ||
    filter.sortOrder !== 'desc' ||
    filter.selectedDemography ||
    filter.selectedPublisher ||
    filter.minScore
  );

  return (
    <header className="sticky top-0 sm:top-2 md:top-4 z-40 px-3 sm:px-6 md:px-12 max-w-[2000px] w-full mx-auto transition-all duration-300">
      <div className="bg-[#F5F5F3]/95 dark:bg-[#121212]/95 backdrop-blur-xl border border-neutral-300 dark:border-neutral-800 rounded-none shadow-sm transition-all duration-300">
        <div className="flex items-center justify-between px-3 sm:px-5 md:px-8 h-14 md:h-16 gap-2 sm:gap-4">
          
          {/* =========================================
              LEFT CORNER: 2 Buttons (Filter + View Mode)
              ========================================= */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* 1. Filter Button */}
            <button
              type="button"
              onClick={onOpenFilterDrawer}
              className={`flex items-center gap-2 text-xs uppercase tracking-[0.15em] px-3.5 sm:px-4 py-1.5 rounded-none border transition-all duration-150 active:scale-95 ${
                isFiltered
                  ? 'bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 border-red-600 dark:border-red-500 font-semibold'
                  : 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-700 hover:border-red-500 hover:text-red-600 dark:hover:text-red-500'
              }`}
              title={t('filter')}
            >
              <SlidersHorizontal size={14} />
              <span className="hidden sm:inline font-medium">{t('filter')}</span>
              {isFiltered && (
                <span className="w-1.5 h-1.5 rounded-none bg-white dark:bg-neutral-950 animate-pulse" />
              )}
            </button>

            {/* 2. Database View Button (Grid / List) */}
            <button
              type="button"
              onClick={() => onViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] px-3.5 sm:px-4 py-1.5 rounded-none border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-500 transition-all duration-150 active:scale-95"
              title={`${t('databaseView')} (${viewMode === 'grid' ? t('grid') : t('list')})`}
            >
              {viewMode === 'grid' ? <LayoutGrid size={14} /> : <LayoutList size={14} />}
              <span className="hidden md:inline font-medium">
                {viewMode === 'grid' ? t('grid').toUpperCase() : t('list').toUpperCase()}
              </span>
            </button>

            {/* 3. Quick Grid Columns Selector (5 to 8 cols) */}
            {viewMode === 'grid' && onGridColumnsChange && (
              <div 
                className="hidden lg:flex items-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-none p-0.5"
                title={`${t('gridColumns')}: ${gridColumns} ${t('itemsPerRow')}`}
              >
                {([5, 6, 7, 8] as GridColumns[]).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => onGridColumnsChange(cols)}
                    className={`px-2 py-1 text-[10px] font-mono font-bold transition-colors ${
                      gridColumns === cols
                        ? 'bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    {cols}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* =========================================
              CENTER: 3-Item Main Bar [Add | Database | Search]
              ========================================= */}
          <div className="flex items-center justify-center flex-1 max-w-md mx-auto">
            <nav className="flex items-center p-1 bg-neutral-200/80 dark:bg-neutral-900/80 border border-neutral-300/80 dark:border-neutral-800 rounded-none relative">
              {/* Option 1: Add */}
              <button
                type="button"
                onClick={() => onMainViewChange('add')}
                className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-mono uppercase tracking-wider font-semibold rounded-none transition-colors duration-150 active:scale-95 ${
                  mainView === 'add'
                    ? 'text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {mainView === 'add' && (
                  <motion.div
                    layoutId="main-nav-pill"
                    transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
                    className="absolute inset-0 bg-red-600 dark:bg-red-500 rounded-none shadow-none"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Plus size={14} strokeWidth={2.5} />
                  <span className="hidden xs:inline sm:inline">{t('add')}</span>
                </span>
              </button>

              {/* Option 2: Database */}
              <button
                type="button"
                onClick={() => onMainViewChange('database')}
                className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-mono uppercase tracking-wider font-semibold rounded-none transition-colors duration-150 active:scale-95 ${
                  mainView === 'database'
                    ? 'text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {mainView === 'database' && (
                  <motion.div
                    layoutId="main-nav-pill"
                    transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
                    className="absolute inset-0 bg-red-600 dark:bg-red-500 rounded-none shadow-none"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Database size={14} />
                  <span className="hidden xs:inline sm:inline">{t('database')}</span>
                </span>
              </button>

              {/* Option 3: Search */}
              <button
                type="button"
                onClick={() => onMainViewChange('search')}
                className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 text-xs font-mono uppercase tracking-wider font-semibold rounded-none transition-colors duration-150 active:scale-95 ${
                  mainView === 'search'
                    ? 'text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {mainView === 'search' && (
                  <motion.div
                    layoutId="main-nav-pill"
                    transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
                    className="absolute inset-0 bg-red-600 dark:bg-red-500 rounded-none shadow-none"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Search size={14} />
                  <span className="hidden xs:inline sm:inline">{t('search')}</span>
                </span>
              </button>
            </nav>
          </div>

          {/* =========================================
              RIGHT CORNER: 2 Buttons (Save + Menu)
              ========================================= */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* 1. Save Button */}
            <button
              type="button"
              onClick={onForceSave}
              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] px-3.5 sm:px-4 py-1.5 rounded-none border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-red-500 hover:text-red-600 dark:hover:text-red-500 transition-all duration-150 active:scale-95"
              title={t('save')}
            >
              <Save size={14} />
              <span className="hidden sm:inline font-medium">{t('save')}</span>
            </button>

            {/* 2. Menu Button */}
            <button
              type="button"
              onClick={onOpenMenuDrawer}
              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] px-3.5 sm:px-4 py-1.5 rounded-none border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-500 transition-all duration-150 active:scale-95"
              title={t('menu')}
            >
              <span className="hidden md:inline font-medium">{t('menu')}</span>
              <Menu size={15} strokeWidth={2} />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
