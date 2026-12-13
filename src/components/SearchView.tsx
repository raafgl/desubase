import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X, Plus, Star } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { Manga, ViewMode, GridColumns } from '../types';
import { MangaCard } from './MangaCard';
import { MangaCover } from './MangaCover';

interface SearchViewProps {
  mangas: Manga[];
  viewMode: ViewMode;
  onSelect: (manga: Manga) => void;
  onEdit: (manga: Manga) => void;
  onDelete: (manga: Manga) => void;
  onOpenAdd: () => void;
  gridColumns?: GridColumns;
}

export const SearchView: React.FC<SearchViewProps> = ({
  mangas,
  viewMode,
  onSelect,
  onEdit,
  onDelete,
  onOpenAdd,
  gridColumns = 5
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Transition Lock (Prevents clicks and hovers during view transitions)
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    setIsTransitioning(true);
    const timer = setTimeout(() => {
      setIsTransitioning(false);
    }, 750);
    return () => clearTimeout(timer);
  }, [viewMode, searchQuery]);

  useEffect(() => {
    // Auto-focus search input when entering Search view
    inputRef.current?.focus();
  }, []);

  // Filter and sort strictly by alphabetical order
  const alphabeticalMangas = useMemo(() => {
    let result = [...mangas];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (m) =>
          (m.title && m.title.toLowerCase().includes(q)) ||
          (m.authors && m.authors.toLowerCase().includes(q)) ||
          (m.originalTitle && m.originalTitle.toLowerCase().includes(q)) ||
          (m.publisher && m.publisher.toLowerCase().includes(q)) ||
          (m.demography && m.demography.toLowerCase().includes(q)) ||
          (m.notes && m.notes.toLowerCase().includes(q)) ||
          (m.readingYear && m.readingYear.toString().includes(q))
      );
    }

    // Strictly alphabetical by title
    result.sort((a, b) => (a.title || '').localeCompare(b.title || ''));

    return result;
  }, [mangas, searchQuery]);

  const [isHoveringItem, setIsHoveringItem] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, transform: 'translateY(10px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      exit={{ opacity: 0, transform: 'translateY(-10px)' }}
      transition={{ duration: 0.5, ease: [0.5, 0, 0.25, 1] }}
      data-hovering={isHoveringItem ? 'true' : 'false'}
      onPointerOver={(e) => {
        if ((e.target as HTMLElement).closest('.series-card, .series-list-item')) {
          if (!isHoveringItem) setIsHoveringItem(true);
        } else {
          if (isHoveringItem) setIsHoveringItem(false);
        }
      }}
      onPointerLeave={() => setIsHoveringItem(false)}
      className="series-view-root space-y-8 pb-24"
    >
      {/* Database-Consistent Section Header */}
      <div className="relative pb-6 mb-8 border-b border-[#fffcef]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center sm:items-baseline gap-4">
            <h2 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#fffcef]">
              {t('searchArchive')}
            </h2>
            <span className="h-7 inline-flex items-center text-xs uppercase font-semibold tracking-wider text-[#fffcef] bg-[#fffcef]/15 px-2.5 rounded-none border border-[#fffcef]">
              {alphabeticalMangas.length} {alphabeticalMangas.length === 1 ? t('entrySingle') : t('entriesCount')}
            </span>
          </div>

          {/* Right side controls if any in future */}
        </div>
      </div>

      {/* Sharp Rectangular Search Bar */}
      <div className="relative w-full">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#fffcef] pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="w-full pl-12 pr-12 py-3.5 bg-transparent border border-[#fffcef] rounded-none text-base text-[#fffcef] placeholder-[#fffcef]/50 focus:outline-none focus:border-[#fffcef] transition-colors font-sans"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-[#fffcef] hover:opacity-75 transition-opacity active:scale-95"
            title={t('clear')}
            aria-label={t('clear')}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Uncategorized Results List or Grid */}
      {alphabeticalMangas.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 border border-dashed border-[#fffcef]/40 rounded-none p-8 sm:p-12 max-w-xl mx-auto text-[#fffcef]">
          <div className="p-4 rounded-none bg-transparent text-[#fffcef] border border-[#fffcef]">
            <Search size={28} strokeWidth={1.5} />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#fffcef]">
              {t('noSearchResults')}
            </h3>
            <p className="text-xs font-mono uppercase tracking-widest text-[#fffcef]/70">
              {t('noEntriesFound')}
            </p>
          </div>
          <div className="flex items-center gap-3 pt-2">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-5 py-2 rounded-none border border-[#fffcef] bg-transparent text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
              >
                {t('clearFilters')}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdd}
              className="flex items-center gap-2 px-6 py-2 rounded-none bg-[#fffcef] text-[#207686] text-xs font-bold uppercase tracking-[0.15em] hover:bg-[#fffcef]/90 transition-opacity active:scale-95 border border-[#fffcef]"
            >
              <Plus size={14} />
              <span>{t('addEntry')}</span>
            </button>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {viewMode === 'grid' ? (
            /* Continuous Uncategorized Grid */
            <motion.div
              key="search-grid"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className={`series-grid-container manga-grid-cols-${gridColumns} gap-x-6 gap-y-12 sm:gap-y-16 ${isTransitioning ? 'pointer-events-none select-none' : ''}`}
            >
              {alphabeticalMangas.map((manga, idx) => (
                <MangaCard
                  key={manga.id}
                  manga={manga}
                  index={idx}
                  onSelect={onSelect}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </motion.div>
          ) : (
            /* Continuous Uncategorized List */
            <motion.div
              key="search-list"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className={`series-list-container flex flex-col divide-y divide-[#fffcef] border-y border-[#fffcef] ${isTransitioning ? 'pointer-events-none select-none' : ''}`}
            >
              {alphabeticalMangas.map((manga, idx) => {
                const enterDelayMs = Math.min((idx % 30) * 100, 3000);

                return (
                  <div
                    key={manga.id}
                    style={{ animationDelay: `${enterDelayMs}ms` }}
                    onClick={() => onSelect(manga)}
                    className="stagger-item series-list-item group flex flex-row items-center gap-4 sm:gap-6 py-3.5 sm:py-4 px-2 sm:px-4 cursor-pointer hover:bg-[#fffcef]/10 transition-all duration-200 rounded-none relative text-[#fffcef]"
                  >
                    {/* Miniature Cover Image */}
                    <div className="relative w-11 sm:w-14 aspect-[2/3] shrink-0 overflow-hidden bg-transparent border border-[#fffcef] rounded-none group-hover:border-[#fffcef] transition-colors duration-300">
                      <MangaCover
                        src={manga.coverImage}
                        alt={manga.title}
                        title={manga.title}
                        authors={manga.authors}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      />
                    </div>

                    {/* Title */}
                    <div className="flex-1 min-w-0 pr-2 sm:pr-4">
                      <h4 className="text-base sm:text-lg font-semibold tracking-tight text-[#fffcef] transition-colors truncate">
                        {manga.title}
                      </h4>
                      {/* Compact info on small mobile screens (<sm) */}
                      <div className="flex sm:hidden items-center gap-1.5 mt-0.5 text-xs text-[#fffcef]/80 truncate">
                        <span className="truncate">{manga.authors || '—'}</span>
                        {manga.publisher && (
                          <>
                            <span className="opacity-40">•</span>
                            <span className="font-medium truncate">{manga.publisher}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Author & Publisher Column */}
                    <div className="hidden sm:flex flex-col items-start w-36 md:w-44 lg:w-52 shrink-0 pr-2 sm:pr-4">
                      <span className="text-sm font-semibold opacity-90 truncate w-full text-[#fffcef]">
                        {manga.authors || '—'}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#fffcef]/80 truncate w-full">
                        {manga.publisher || '—'}
                      </span>
                    </div>

                    {/* Demography Column (Desktop) */}
                    <div className="hidden lg:flex flex-col items-start w-24 shrink-0 pr-2 sm:pr-4">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#fffcef]/80 capitalize">
                        {manga.demography || '—'}
                      </span>
                    </div>

                    {/* Year & Volume Count */}
                    <div className="flex flex-col items-end sm:items-start w-20 sm:w-24 md:w-28 shrink-0">
                      <span className="text-sm font-semibold opacity-90 tabular-nums text-[#fffcef]">
                        {manga.readingYear || '—'}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#fffcef]/80 tabular-nums">
                        {manga.volumes} {manga.volumes === 1 ? t('vol') : t('vols')}
                      </span>
                    </div>

                    {/* Score Badge */}
                    <div className="flex items-center justify-end w-16 sm:w-20 shrink-0">
                      <div className="text-xs font-bold tracking-tight px-2.5 py-1 rounded-none border border-[#fffcef] bg-[#fffcef]/15 text-[#fffcef] tabular-nums flex items-center gap-1 transition-colors">
                        <Star size={11} className="fill-current" />
                        <span>{Math.round(manga.score || 0)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </motion.div>
  );
};
