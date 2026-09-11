import React from 'react';
import { Manga } from '../types';
import { useTranslation } from '../context/LanguageContext';
import { Star } from 'lucide-react';
import { MangaCover } from './MangaCover';

interface MangaListItemProps {
  manga: Manga;
  onSelect: (manga: Manga) => void;
  index: number;
}

export const MangaListItem = React.memo<MangaListItemProps>(({ manga, onSelect, index }) => {
  const { t } = useTranslation();
  const enterDelayMs = Math.min((index % 30) * 100, 3000);

  return (
    <div
      style={{ animationDelay: `${enterDelayMs}ms` }}
      onClick={() => onSelect(manga)}
      className="stagger-item series-list-item group flex flex-row items-center gap-4 sm:gap-6 py-3.5 sm:py-4 px-2 sm:px-4 cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-neutral-900/50 transition-colors duration-200 rounded-none relative"
    >
      {/* Miniature Cover Image */}
      <div className="relative w-11 sm:w-14 aspect-[2/3] shrink-0 overflow-hidden bg-[#EBEBE9] dark:bg-[#1A1A1A] border border-neutral-300/80 dark:border-neutral-800 rounded-none group-hover:border-red-600 dark:group-hover:border-red-500 transition-colors duration-300">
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
        <h4 className="text-base sm:text-lg font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors truncate">
          {manga.title}
        </h4>
        {/* Compact info on small mobile screens (<sm) */}
        <div className="flex sm:hidden items-center gap-1.5 mt-0.5 text-xs text-neutral-500 truncate">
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
        <span className="text-sm font-semibold opacity-80 truncate w-full text-neutral-900 dark:text-neutral-200">
          {manga.authors || '—'}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60 truncate w-full">
          {manga.publisher || '—'}
        </span>
      </div>

      {/* Demography Pill / Info (Desktop) */}
      <div className="hidden lg:flex flex-col items-start w-24 shrink-0 pr-2 sm:pr-4">
        <span className="text-xs font-semibold uppercase tracking-wider opacity-75 capitalize">
          {manga.demography || '—'}
        </span>
      </div>

      {/* Year & Volume Count */}
      <div className="flex flex-col items-end sm:items-start w-20 sm:w-24 md:w-28 shrink-0">
        <span className="text-sm font-semibold opacity-80 tabular-nums text-neutral-900 dark:text-neutral-200">
          {manga.readingYear || '—'}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-50 tabular-nums">
          {manga.volumes} {manga.volumes === 1 ? t('vol') : t('vols')}
        </span>
      </div>

      {/* Score Badge */}
      <div className="flex items-center justify-end w-16 sm:w-20 shrink-0">
        <div className="text-xs font-bold tracking-tight px-2.5 py-1 rounded-none border border-neutral-300/80 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80 text-neutral-900 dark:text-white tabular-nums flex items-center gap-1 group-hover:border-red-600 dark:group-hover:border-red-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors">
          <Star size={11} className="fill-current" />
          <span>{Math.round(manga.score || 0)}</span>
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.manga.id === nextProps.manga.id && 
         prevProps.manga.updatedAt === nextProps.manga.updatedAt &&
         prevProps.index === nextProps.index;
});
