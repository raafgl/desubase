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
        className="pointer-events-auto h-[48px] sm:h-[56px] flex items-stretch border border-[#fffcef] bg-[#fffcef]/10 backdrop-blur-xl shadow-2xl overflow-hidden divide-x divide-[#fffcef] rounded-none w-full sm:w-auto text-[#fffcef]"
      >
        {/* 1. Add View Button */}
        <button
          type="button"
          onClick={() => onMainViewChange('add')}
          className={`flex-1 sm:flex-initial sm:w-32 md:w-36 flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-full text-[11px] sm:text-xs uppercase tracking-[0.15em] transition-colors duration-200 outline-none select-none ${
            mainView === 'add'
              ? 'bg-[#fffcef] text-[#f0867b] font-bold'
              : 'bg-transparent text-[#fffcef] hover:bg-[#fffcef]/15 font-medium'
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
              ? 'bg-[#fffcef] text-[#7b75b4] font-bold'
              : 'bg-transparent text-[#fffcef] hover:bg-[#fffcef]/15 font-medium'
          }`}
          title={t('databaseView')}
        >
          <Database size={14} strokeWidth={2} />
          <span>{t('database')}</span>
          {displayCount !== undefined && (
            <span
              className={`text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 font-mono tabular-nums transition-colors ${
                mainView === 'database'
                  ? 'bg-[#7b75b4]/20 text-[#7b75b4] font-bold'
                  : 'bg-[#fffcef]/20 text-[#fffcef]'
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
              ? 'bg-[#fffcef] text-[#207686] font-bold'
              : 'bg-transparent text-[#fffcef] hover:bg-[#fffcef]/15 font-medium'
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
