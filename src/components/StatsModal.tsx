import { useTranslation } from '../context/LanguageContext';
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga, MainView } from '../types';
import { X, BarChart3, Layers, Building2, ChevronDown, ChevronUp } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ModalMeshBackground } from './ModalMeshBackground';

interface StatsContentProps {
  mangas: Manga[];
  mainView?: MainView;
}

export const StatsContent: React.FC<StatsContentProps> = ({ mangas, mainView = 'database' }) => {
  const { t } = useTranslation();
  const [showAllPublishers, setShowAllPublishers] = useState(false);

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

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
    <div className="space-y-8 pb-4 text-[#fffcef]">
      {/* Main Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-2 border-b border-[#fffcef]/30 pb-6">
        <div>
          <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
            {t('totalEntries')}
          </span>
          <span className="text-4xl sm:text-5xl font-bold tracking-tight text-[#fffcef] tabular-nums">
            {stats.totalMangas}
          </span>
        </div>

        <div className="sm:border-l border-[#fffcef]/30 sm:pl-6">
          <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
            {t('totalVolumes')}
          </span>
          <span className="text-4xl sm:text-5xl font-bold tracking-tight text-[#fffcef] tabular-nums">
            {stats.totalVolumes}
          </span>
        </div>

        <div className="sm:border-l border-[#fffcef]/30 sm:pl-6">
          <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-1.5">
            {t('averageScore')}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight text-[#fffcef] tabular-nums">
              {stats.avgScore}
            </span>
            <span className="text-sm font-mono text-[#fffcef]/70">/ 10</span>
          </div>
        </div>
      </div>

      {/* Score Distribution Chart */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
            {t('scoreDistribution')}
          </h4>
        </div>

        <div className="space-y-2">
          {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(score => {
            const count = stats.scoreCounts[score] || 0;
            const percentage = stats.totalMangas > 0 ? (count / stats.totalMangas) * 100 : 0;
            
            return (
              <div key={score} className="flex items-center gap-3 text-xs font-mono">
                <span className="w-5 text-right font-bold text-[#fffcef] tabular-nums">
                  {score}
                </span>
                <div className="flex-1 h-3 bg-black/20 border border-[#fffcef]/30 overflow-hidden">
                  <div 
                    className="h-full bg-[#fffcef] transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-[#fffcef]/80 tabular-nums">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Demography Distribution */}
      {stats.demographiesSorted.length > 0 && (
        <div className="pt-6 border-t border-[#fffcef]/30 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-[#fffcef]" />
              <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
                {t('demographyDistribution')}
              </h4>
            </div>
            <span className="text-[10px] font-mono text-[#fffcef]/80">
              {stats.distinctDemographiesCount} {t('distinctDemographies')}
            </span>
          </div>

          {/* Demography Composite Proportional Bar */}
          <div className="w-full h-3 bg-black/20 border border-[#fffcef]/30 overflow-hidden flex">
            {stats.demographiesSorted.map((demo, idx) => {
              const opacities = [
                'bg-[#fffcef]',
                'bg-[#fffcef]/80',
                'bg-[#fffcef]/60',
                'bg-[#fffcef]/45',
                'bg-[#fffcef]/30',
                'bg-[#fffcef]/20'
              ];
              const color = opacities[idx % opacities.length];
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
                className="p-3 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between min-w-0">
                  <span className="font-bold text-xs uppercase tracking-wider text-[#fffcef] truncate">
                    {demo.displayName}
                  </span>
                  <span className={`text-[11px] font-mono font-bold bg-[#fffcef] ${sectionActiveTextColor} px-1.5 py-0.5 shrink-0`}>
                    {demo.percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="w-full h-1.5 bg-black/20 overflow-hidden">
                  <div 
                    className="h-full bg-[#fffcef] transition-all duration-500"
                    style={{ width: `${demo.percentage}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-[#fffcef]/80">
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
        <div className="pt-6 border-t border-[#fffcef]/30 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 size={14} className="text-[#fffcef]" />
              <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
                {t('publisherDistribution')}
              </h4>
            </div>
            <span className="text-[10px] font-mono text-[#fffcef]/80">
              {stats.distinctPublishersCount} {t('distinctPublishers')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visiblePublishers.map((pub, idx) => (
              <div 
                key={pub.name}
                className="p-3 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 shrink-0 bg-[#fffcef] ${sectionActiveTextColor}`}>
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-xs uppercase tracking-wide text-[#fffcef] truncate">
                      {pub.displayName}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {pub.avgScore && (
                      <span className="text-[10px] font-mono font-bold text-[#fffcef] px-1.5 py-0.5 border border-[#fffcef]/40 bg-black/20">
                        ★ {pub.avgScore}
                      </span>
                    )}
                    <span className="text-[11px] font-mono font-bold text-[#fffcef] px-1.5 py-0.5 border border-[#fffcef]/40 bg-black/20">
                      {pub.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-black/20 overflow-hidden">
                  <div 
                    className="h-full bg-[#fffcef] transition-all duration-500"
                    style={{ width: `${(pub.count / (stats.publishersSorted[0]?.count || 1)) * 100}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-[#fffcef]/80">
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
                className="text-xs font-mono uppercase tracking-wider font-semibold text-[#fffcef] border border-[#fffcef]/50 px-4 py-2 bg-black/20 hover:bg-[#fffcef]/20 transition-colors flex items-center gap-2 cursor-pointer active:scale-95"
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
        <div className="pt-6 border-t border-[#fffcef]/30 space-y-3">
          <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
            {t('readingActivityByYear')}
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {stats.yearsSorted.map(year => (
              <div key={year} className="p-3 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-[#fffcef]">{year}</span>
                <span className={`text-[11px] px-2 py-0.5 font-mono font-bold bg-[#fffcef] ${sectionActiveTextColor}`}>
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
  mainView?: MainView;
}

export const StatsModal: React.FC<StatsModalProps> = ({ mangas, isOpen, onClose, mainView = 'database' }) => {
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
            className="w-full max-w-4xl bg-transparent shadow-2xl border border-[#fffcef] rounded-none overflow-hidden flex flex-col my-auto relative max-h-[88vh] text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Header Bar */}
            <div className="h-12 border-b border-[#fffcef] px-6 sm:px-8 flex items-center justify-between bg-[#fffcef]/10 backdrop-blur shrink-0 relative z-10">
              <div className="flex items-center gap-2">
                <BarChart3 size={14} className="text-[#fffcef]" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#fffcef]">
                  {t('archiveStatistics')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <div 
              className="p-6 sm:p-8 md:p-10 overflow-y-auto flex-1 min-h-0 overscroll-contain relative z-10" 
              data-lenis-prevent
            >
              <StatsContent mangas={mangas} mainView={mainView} />
            </div>

            {/* Modal Footer */}
            <div className="px-6 sm:px-8 py-3.5 border-t border-[#fffcef] bg-[#fffcef]/10 flex justify-end shrink-0 relative z-10">
              <button
                type="button"
                onClick={onClose}
                className={`px-6 py-2 border border-[#fffcef] bg-[#fffcef] ${sectionActiveTextColor} text-xs font-bold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity active:scale-95`}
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
