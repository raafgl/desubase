import React from 'react';
import { motion } from 'motion/react';
import { MainView } from '../types';
import { useTranslation } from '../context/LanguageContext';
import { Plus, Database, Search } from 'lucide-react';

interface FloatingNavProps {
  mainView: MainView;
  onMainViewChange: (view: MainView) => void;
  filteredCount?: number;
  totalCount?: number;
}

export const FloatingNav: React.FC<FloatingNavProps> = ({
  mainView,
  onMainViewChange,
  filteredCount,
  totalCount
}) => {
  const { t } = useTranslation();
  const displayCount = totalCount !== undefined ? totalCount : filteredCount;

  return (
    <div className="fixed bottom-4 sm:bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 w-full max-w-sm sm:max-w-md md:max-w-lg flex justify-center">
      <motion.nav
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
        className="pointer-events-auto h-[48px] sm:h-[56px] flex items-stretch border border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3]/95 dark:bg-[#0C0C0C]/95 backdrop-blur-xl shadow-2xl overflow-hidden divide-x divide-neutral-300 dark:divide-neutral-800 rounded-none w-full sm:w-auto"
      >
        {/* 1. Add View Button */}
        <button
          type="button"
          onClick={() => onMainViewChange('add')}
          className={`flex-1 sm:flex-initial sm:w-32 md:w-36 flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-full text-[11px] sm:text-xs uppercase tracking-[0.15em] transition-colors duration-200 outline-none select-none ${
            mainView === 'add'
              ? 'bg-red-600 dark:bg-red-500 text-white font-bold'
              : 'bg-transparent text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-900/60 hover:text-neutral-950 dark:hover:text-white font-medium'
          }`}
          title={t('addNewManga')}
        >
          <Plus size={14} strokeWidth={2.2} />
          <span>{t('add')}</span>
        </button>

        {/* 2. Database View Button */}
        <button
          type="button"
          onClick={() => onMainViewChange('database')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2.5 px-4 sm:px-8 h-full text-[11px] sm:text-xs uppercase tracking-[0.15em] transition-colors duration-200 outline-none select-none ${
            mainView === 'database'
              ? 'bg-red-600 dark:bg-red-500 text-white font-bold'
              : 'bg-transparent text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-900/60 hover:text-neutral-950 dark:hover:text-white font-medium'
          }`}
          title={t('databaseView')}
        >
          <Database size={14} strokeWidth={2} />
          <span>{t('database')}</span>
          {displayCount !== undefined && (
            <span
              className={`text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 font-mono tabular-nums transition-colors ${
                mainView === 'database'
                  ? 'bg-white/20 text-white'
                  : 'bg-neutral-200/80 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {displayCount}
            </span>
          )}
        </button>

        {/* 3. Search View Button */}
        <button
          type="button"
          onClick={() => onMainViewChange('search')}
          className={`flex-1 sm:flex-initial sm:w-32 md:w-36 flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-full text-[11px] sm:text-xs uppercase tracking-[0.15em] transition-colors duration-200 outline-none select-none ${
            mainView === 'search'
              ? 'bg-red-600 dark:bg-red-500 text-white font-bold'
              : 'bg-transparent text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-900/60 hover:text-neutral-950 dark:hover:text-white font-medium'
          }`}
          title={t('searchArchive')}
        >
          <Search size={14} strokeWidth={2} />
          <span>{t('search')}</span>
        </button>
      </motion.nav>
    </div>
  );
};
