import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Star, BookOpen, Type, Layers, ChevronRight, ChevronLeft, ArrowUp } from 'lucide-react';
import { SortField } from '../types';
import { useTranslation } from '../context/LanguageContext';

export interface Segment {
  key: string;
  label: string;
  count: number;
  page?: number;
}

interface QuickNavSidebarProps {
  segments: Segment[];
  sortField: SortField;
  onSegmentClick?: (segment: Segment) => void;
}

export const QuickNavSidebar: React.FC<QuickNavSidebarProps> = ({
  segments,
  sortField,
  onSegmentClick
}) => {
  const { t } = useTranslation();
  const [activeKey, setActiveKey] = useState<string>('');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  useEffect(() => {
    if (segments.length === 0) return;

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 160;
      
      let currentActive = segments[0]?.key || '';
      for (const segment of segments) {
        const el = document.getElementById(segment.key);
        if (el) {
          const top = el.offsetTop;
          if (scrollPosition >= top) {
            currentActive = segment.key;
          }
        }
      }
      setActiveKey(currentActive);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [segments]);

  if (segments.length <= 1) return null;

  const scrollToSegment = (seg: Segment) => {
    if (onSegmentClick) {
      onSegmentClick(seg);
      setActiveKey(seg.key);
      return;
    }
    const el = document.getElementById(seg.key);
    if (el) {
      const yOffset = -100;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
      setActiveKey(seg.key);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getSortIcon = () => {
    switch (sortField) {
      case 'readingYear': return <Calendar size={13} />;
      case 'score': return <Star size={13} />;
      case 'volumes': return <BookOpen size={13} />;
      case 'title': return <Type size={13} />;
      case 'demography': return <Layers size={13} />;
      case 'publisher': return <Layers size={13} />;
      default: return <Layers size={13} />;
    }
  };

  const getSortTitle = () => {
    switch (sortField) {
      case 'readingYear': return t('years');
      case 'score': return t('grades');
      case 'volumes': return t('vols');
      case 'title': return t('alpha');
      case 'demography': return t('demo');
      case 'publisher': return t('pub');
      default: return t('segs');
    }
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="fixed right-3 md:right-6 top-1/2 -translate-y-1/2 z-30 flex items-center"
    >
      <div className="relative flex items-center bg-[#F5F5F3]/90 dark:bg-[#121212]/90 backdrop-blur-xl border border-neutral-300 dark:border-neutral-800 rounded-2xl shadow-2xl p-2 transition-all duration-300">
        
        {/* Toggle Button */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-xl hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
          title={isCollapsed ? t('expandQuickAccess') : t('collapseQuickAccess')}
          aria-label={isCollapsed ? t('expandQuickAccess') : t('collapseQuickAccess')}
        >
          {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>

        {!isCollapsed && (
          <div className="flex flex-col gap-2 pl-1 pr-2 max-h-[70vh] overflow-y-auto no-scrollbar min-w-[130px]">
            {/* Header label */}
            <div className="flex items-center justify-between px-2 py-1 border-b border-neutral-200 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500">
              <div className="flex items-center gap-1.5">
                {getSortIcon()}
                <span>{getSortTitle()}</span>
              </div>
              <button 
                type="button"
                onClick={scrollToTop}
                className="opacity-50 hover:opacity-100 transition-opacity"
                title={t('scrollToTop')}
                aria-label={t('scrollToTop')}
              >
                <ArrowUp size={12} />
              </button>
            </div>

            {/* Segment Jump Buttons */}
            <div className="flex flex-col gap-1 my-1">
              {segments.map((seg) => {
                const isActive = activeKey === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => scrollToSegment(seg)}
                    className={`group relative flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg text-xs font-medium transition-all text-left ${
                      isActive
                        ? 'bg-red-600 text-white dark:bg-red-500 dark:text-neutral-950 font-bold shadow-md'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800/70 hover:text-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    <span className="truncate font-semibold">{seg.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums font-bold transition-colors ${
                        isActive
                          ? 'bg-black/20 dark:bg-black/20 text-white dark:text-neutral-950'
                          : 'opacity-50 group-hover:opacity-100'
                      }`}
                    >
                      {seg.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Collapsed View Indicator */}
        {isCollapsed && (
          <div 
            onClick={() => setIsCollapsed(false)}
            className="flex flex-col gap-1.5 px-1 py-2 items-center cursor-pointer select-none"
            title="Click to expand segments"
          >
            <span className="text-red-600 dark:text-red-500">{getSortIcon()}</span>
            <div className="w-1 h-8 bg-neutral-300 dark:bg-neutral-700 rounded-full my-1" />
            <span className="text-[9px] uppercase font-bold opacity-60 rotate-90 my-2 whitespace-nowrap tracking-wider tabular-nums">
              {segments.length} {t('segs')}
            </span>
          </div>
        )}
      </div>
    </motion.aside>
  );
};
