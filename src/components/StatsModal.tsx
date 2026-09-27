import { useTranslation } from '../context/LanguageContext';
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga } from '../types';
import { X, BarChart3, Layers, Building2, ChevronDown, ChevronUp } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface StatsContentProps {
  mangas: Manga[];
}

export const StatsContent: React.FC<StatsContentProps> = ({ mangas }) => {
  const { t } = useTranslation();
  const [showAllPublishers, setShowAllPublishers] = useState(false);

  const stats = useMemo(() => {
    const totalMangas = mangas.length;
    const totalVolumes = mangas.reduce((sum, m) => sum + (m.volumes || 0), 0);
    const avgScore = totalMangas > 0 
      ? Math.round(mangas.reduce((sum, m) => sum + (m.score || 0), 0) / totalMangas) 
      : 0;

    const scoreCounts: Record<number, number> = {};
    for (let i = 0; i <= 10; i++) scoreCounts[i] = 0;
    
    const demoCounts: Record<string, { count: number; volumes: number }> = {};
    const pubCounts: Record<string, { count: number; volumes: number; totalScore: number; scoredCount: number }> = {};
    const yearCounts: Record<number, number> = {};

    mangas.forEach(m => {
      const scoreInt = Math.min(10, Math.max(0, Math.round(m.score || 0)));
      scoreCounts[scoreInt] = (scoreCounts[scoreInt] || 0) + 1;

      // Demography
      const rawDemo = (m.demography || '').trim();
      const demoKey = rawDemo || 'unspecified';
      if (!demoCounts[demoKey]) {
        demoCounts[demoKey] = { count: 0, volumes: 0 };
      }
      demoCounts[demoKey].count += 1;
      demoCounts[demoKey].volumes += (m.volumes || 0);

      // Publisher
      const rawPub = (m.publisher || '').trim();
      const pubKey = rawPub || 'unspecified';
      if (!pubCounts[pubKey]) {
        pubCounts[pubKey] = { count: 0, volumes: 0, totalScore: 0, scoredCount: 0 };
      }
      pubCounts[pubKey].count += 1;
      pubCounts[pubKey].volumes += (m.volumes || 0);
      if (typeof m.score === 'number' && m.score > 0) {
        pubCounts[pubKey].totalScore += m.score;
        pubCounts[pubKey].scoredCount += 1;
      }

      // Year
      if (m.readingYear) {
        yearCounts[m.readingYear] = (yearCounts[m.readingYear] || 0) + 1;
      }
    });

    const demographiesSorted = Object.entries(demoCounts)
      .map(([name, data]) => ({
        name,
        displayName: name === 'unspecified' ? t('unspecified') : name,
        count: data.count,
        volumes: data.volumes,
        percentage: totalMangas > 0 ? (data.count / totalMangas) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count || b.volumes - a.volumes);

    const publishersSorted = Object.entries(pubCounts)
      .map(([name, data]) => ({
        name,
        displayName: name === 'unspecified' ? t('unspecified') : name,
        count: data.count,
        volumes: data.volumes,
        avgScore: data.scoredCount > 0 ? (data.totalScore / data.scoredCount).toFixed(1) : null,
        percentage: totalMangas > 0 ? (data.count / totalMangas) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count || b.volumes - a.volumes);

    const distinctPublishersCount = Object.keys(pubCounts).filter(k => k !== 'unspecified').length;
    const distinctDemographiesCount = Object.keys(demoCounts).filter(k => k !== 'unspecified').length;

    return {
      totalMangas,
      totalVolumes,
      avgScore,
      scoreCounts,
      demographiesSorted,
      publishersSorted,
      distinctPublishersCount,
      distinctDemographiesCount,
      yearsSorted: Object.keys(yearCounts).map(Number).sort((a, b) => b - a),
      yearCounts
    };
  }, [mangas, t]);

  const visiblePublishers = showAllPublishers 
    ? stats.publishersSorted 
    : stats.publishersSorted.slice(0, 6);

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

      {/* Demography Distribution */}
      {stats.demographiesSorted.length > 0 && (
        <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-red-600 dark:text-red-500" />
              <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
                {t('demographyDistribution')}
              </h4>
            </div>
            <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
              {stats.distinctDemographiesCount} {t('distinctDemographies')}
            </span>
          </div>

          {/* Demography Composite Proportional Bar */}
          <div className="w-full h-3 bg-neutral-200 dark:bg-neutral-800/80 border border-neutral-300/60 dark:border-neutral-700/60 overflow-hidden flex">
            {stats.demographiesSorted.map((demo, idx) => {
              const colors = [
                'bg-red-600 dark:bg-red-500',
                'bg-neutral-900 dark:bg-neutral-200',
                'bg-neutral-500 dark:bg-neutral-500',
                'bg-red-400 dark:bg-red-700',
                'bg-neutral-400 dark:bg-neutral-600',
                'bg-neutral-300 dark:bg-neutral-700',
              ];
              const color = colors[idx % colors.length];
              return (
                <div
                  key={demo.name}
                  className={`h-full ${color} transition-all duration-500`}
                  style={{ width: `${demo.percentage}%` }}
                  title={`${demo.displayName}: ${demo.count} (${demo.percentage.toFixed(1)}%)`}
                />
              );
            })}
          </div>

          {/* Demography Grid Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {stats.demographiesSorted.map((demo) => (
              <div 
                key={demo.name}
                className="p-3 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between min-w-0">
                  <span className="font-bold text-xs uppercase tracking-wider text-neutral-900 dark:text-neutral-100 truncate">
                    {demo.displayName}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-red-600 dark:text-red-400 px-1.5 py-0.5 bg-red-500/10 shrink-0">
                    {demo.percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div 
                    className="h-full bg-red-600 dark:bg-red-500 transition-all duration-500"
                    style={{ width: `${demo.percentage}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  <span>
                    {demo.count} {demo.count === 1 ? t('entrySingle') : t('entriesCount')}
                  </span>
                  <span>
                    {demo.volumes} {t('volumesCount')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Publisher Distribution */}
      {stats.publishersSorted.length > 0 && (
        <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 size={14} className="text-red-600 dark:text-red-500" />
              <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
                {t('publisherDistribution')}
              </h4>
            </div>
            <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
              {stats.distinctPublishersCount} {t('distinctPublishers')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visiblePublishers.map((pub, idx) => (
              <div 
                key={pub.name}
                className="p-3 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 shrink-0 ${
                      idx === 0 
                        ? 'bg-red-600 text-white' 
                        : idx < 3
                        ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                        : 'border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                    }`}>
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-xs uppercase tracking-wide text-neutral-900 dark:text-neutral-100 truncate">
                      {pub.displayName}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {pub.avgScore && (
                      <span className="text-[10px] font-mono font-bold text-neutral-700 dark:text-neutral-300 px-1.5 py-0.5 bg-neutral-200/80 dark:bg-neutral-800 border border-neutral-300/50 dark:border-neutral-700/50">
                        ★ {pub.avgScore}
                      </span>
                    )}
                    <span className="text-[11px] font-mono font-bold text-red-600 dark:text-red-400 px-1.5 py-0.5 bg-red-500/10">
                      {pub.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div 
                    className="h-full bg-neutral-900 dark:bg-neutral-200 transition-all duration-500"
                    style={{ width: `${(pub.count / (stats.publishersSorted[0]?.count || 1)) * 100}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  <span>
                    {pub.count} {pub.count === 1 ? t('entrySingle') : t('entriesCount')}
                  </span>
                  <span>
                    {pub.volumes} {t('volumesCount')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {stats.publishersSorted.length > 6 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllPublishers(!showAllPublishers)}
                className="text-xs font-mono uppercase tracking-wider font-semibold text-neutral-700 dark:text-neutral-300 hover:text-red-600 dark:hover:text-red-400 border border-neutral-300 dark:border-neutral-800 px-4 py-2 bg-white/50 dark:bg-neutral-900/50 hover:border-neutral-400 dark:hover:border-neutral-700 transition-colors flex items-center gap-2 cursor-pointer"
              >
                {showAllPublishers ? (
                  <>
                    <ChevronUp size={14} />
                    <span>{t('showFewerPublishers')}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} />
                    <span>{t('showAllPublishers')} ({stats.publishersSorted.length})</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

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
