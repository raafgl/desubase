import React from 'react';
import { Manga } from '../types';
import { useTranslation } from '../context/LanguageContext';
import { Star } from 'lucide-react';
import { MangaCover } from './MangaCover';

interface MangaCardProps {
  manga: Manga;
  onSelect: (manga: Manga) => void;
  onEdit?: (manga: Manga) => void;
  onDelete?: (manga: Manga) => void;
  index: number;
}

export const MangaCard = React.memo<MangaCardProps>(({
  manga,
  onSelect,
  index = 0
}) => {
  const { t } = useTranslation();
  const enterDelayMs = Math.min((index % 30) * 100, 3000);

  return (
    <div
      style={{ animationDelay: `${enterDelayMs}ms` }}
      onClick={() => onSelect(manga)}
      className="stagger-item series-card group flex flex-col cursor-pointer origin-center transition-opacity duration-200"
    >
      <div className="relative w-full overflow-hidden bg-transparent mb-3.5 aspect-[2/3] border border-[#fffcef] rounded-none shadow-none group-hover:border-[#fffcef] transition-colors duration-300">
        {/* Full Color Cover Image with Fallback */}
        <MangaCover
          src={manga.coverImage}
          alt={manga.title}
          title={manga.title}
          authors={manga.authors}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
        />

        {/* Score Badge */}
        <div className="absolute top-3 right-3 text-xs font-bold tracking-tight px-2.5 py-1 rounded-none border border-[#fffcef] bg-[#fffcef]/15 backdrop-blur-md text-[#fffcef] shadow-none z-10 flex items-center gap-1 tabular-nums transition-colors">
          <Star size={11} className="fill-current" />
          <span>{Math.round(manga.score || 0)}</span>
        </div>
      </div>

      <div className="flex flex-col flex-1 px-1 text-[#fffcef]">
        <h3 className="text-base md:text-lg font-semibold tracking-tight leading-snug transition-colors line-clamp-2 text-[#fffcef]">
          {manga.title}
        </h3>
        <div className="flex items-center justify-between mt-auto pt-2">
          <p className="text-xs uppercase tracking-wider text-[#fffcef]/80 truncate pr-3 font-medium">
            {manga.authors}
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#fffcef]/80 shrink-0 tabular-nums">
            {manga.volumes} {manga.volumes === 1 ? t('vol') : t('vols')}
          </p>
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.manga.id === nextProps.manga.id && 
         prevProps.manga.updatedAt === nextProps.manga.updatedAt &&
         prevProps.index === nextProps.index;
});

