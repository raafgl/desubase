import { useTranslation } from '../context/LanguageContext';
import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga } from '../types';
import { X, BarChart3 } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface StatsContentProps {
  mangas: Manga[];
}

export const StatsContent: React.FC<StatsContentProps> = ({ mangas }) => {
  const { t } = useTranslation();

  const stats = useMemo(() => {
    const totalMangas = mangas.length;
    const totalVolumes = mangas.reduce((sum, m) => sum + (m.volumes || 0), 0);
    const avgScore = totalMangas > 0 
      ? Math.round(mangas.reduce((sum, m) => sum + (m.score || 0), 0) / totalMangas) 
      : 0;

    const scoreCounts: Record<number, number> = {};
    for (let i = 0; i <= 10; i++) scoreCounts[i] = 0;
    
    const demoCounts: Record<string, number> = {};
    const yearCounts: Record<number, number> = {};

    mangas.forEach(m => {
      const scoreInt = Math.min(10, Math.max(0, Math.round(m.score || 0)));
      scoreCounts[scoreInt] = (scoreCounts[scoreInt] || 0) + 1;

      if (m.demography) {
        demoCounts[m.demography] = (demoCounts[m.demography] || 0) + 1;
      }
      if (m.readingYear) {
        yearCounts[m.readingYear] = (yearCounts[m.readingYear] || 0) + 1;
      }
    });

    return {
      totalMangas,
      totalVolumes,
      avgScore,
      scoreCounts,
      yearsSorted: Object.keys(yearCounts).map(Number).sort((a, b) => b - a),
      yearCounts
    };
  }, [mangas]);

  return (
    <div className="space-y-8 pb-4">
      {/* Main Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-2 border-b border-neutral-300/70 dark:border-neutral-800 pb-6">
        <div>
          <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
            {t('totalEntries')}
          </span>
          <span className="text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 tabular-nums">
            {stats.totalMangas}
          </span>
        </div>

        <div className="sm:border-l border-neutral-300/70 dark:border-neutral-800 sm:pl-6">
          <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
            {t('totalVolumes')}
          </span>
          <span className="text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 tabular-nums">
            {stats.totalVolumes}
          </span>
        </div>

        <div className="sm:border-l border-neutral-300/70 dark:border-neutral-800 sm:pl-6">
          <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-1.5">
            {t('averageScore')}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight text-red-600 dark:text-red-500 tabular-nums">
              {stats.avgScore}
            </span>
            <span className="text-sm font-mono text-neutral-500 dark:text-neutral-400">/ 10</span>
          </div>
        </div>
      </div>

      {/* Score Distribution Chart */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
            {t('scoreDistribution')}
          </h4>
        </div>

        <div className="space-y-2">
          {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(score => {
            const count = stats.scoreCounts[score] || 0;
            const percentage = stats.totalMangas > 0 ? (count / stats.totalMangas) * 100 : 0;
            
            return (
              <div key={score} className="flex items-center gap-3 text-xs font-mono">
                <span className="w-5 text-right font-bold text-neutral-700 dark:text-neutral-300 tabular-nums">
                  {score}
                </span>
                <div className="flex-1 h-3 bg-neutral-200 dark:bg-neutral-800/80 border border-neutral-300/60 dark:border-neutral-700/60 overflow-hidden">
                  <div 
                    className="h-full bg-red-600 dark:bg-red-500 transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-neutral-600 dark:text-neutral-400 tabular-nums">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reading Years Distribution */}
      {stats.yearsSorted.length > 0 && (
        <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-3">
          <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
            {t('readingActivityByYear')}
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {stats.yearsSorted.map(year => (
              <div key={year} className="p-3 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-neutral-900 dark:text-neutral-100">{year}</span>
                <span className="text-[11px] px-2 py-0.5 border border-neutral-300 dark:border-neutral-800 font-mono font-bold text-red-600 dark:text-red-400 bg-red-500/10">
                  {stats.yearCounts[year]} {stats.yearCounts[year] === 1 ? t('mangaUnit') : t('mangasUnit')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface StatsModalProps {
  mangas: Manga[];
  isOpen: boolean;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ mangas, isOpen, onClose }) => {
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
      {isOpen && (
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
            className="w-full max-w-4xl bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden flex flex-col my-auto relative max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 sm:px-8 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <div className="flex items-center gap-2">
                <BarChart3 size={14} className="text-red-600 dark:text-red-500" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-neutral-900 dark:text-neutral-100">
                  {t('archiveStatistics')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <div 
              className="p-6 sm:p-8 md:p-10 overflow-y-auto flex-1 min-h-0 overscroll-contain" 
              data-lenis-prevent
            >
              <StatsContent mangas={mangas} />
            </div>

            {/* Modal Footer */}
            <div className="px-6 sm:px-8 py-3.5 border-t border-neutral-300 dark:border-neutral-800 bg-[#EBEBE9]/40 dark:bg-[#121212]/40 flex justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-neutral-300 dark:border-neutral-700 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity active:scale-95"
              >
                {t('close')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
