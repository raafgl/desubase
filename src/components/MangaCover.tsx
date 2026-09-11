import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface MangaCoverProps {
  src?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: 'lazy' | 'eager';
  title?: string;
  authors?: string;
}

export const MangaCover: React.FC<MangaCoverProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  loading = 'lazy',
  title,
  authors
}) => {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // If no source or error occurred, render Swiss-style fallback
  if (!src || hasError) {
    return (
      <div
        className={`w-full h-full bg-[#E5E5E3] dark:bg-[#161616] flex flex-col items-center justify-center p-3 text-center select-none overflow-hidden relative border border-dashed border-neutral-300 dark:border-neutral-800 ${containerClassName}`}
        title={alt}
      >
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:8px_8px] pointer-events-none" />
        <div className="p-2 border border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-900/60 text-neutral-400 dark:text-neutral-500 mb-2 shrink-0">
          <BookOpen size={18} strokeWidth={1.5} />
        </div>
        <p className="text-[11px] font-bold tracking-tight text-neutral-800 dark:text-neutral-200 line-clamp-2 leading-tight uppercase">
          {title || alt}
        </p>
        {authors && (
          <p className="text-[9px] font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">
            {authors}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#EBEBE9] dark:bg-[#1A1A1A] ${containerClassName}`}>
      {/* Subtle loader placeholder shimmer while fetching */}
      {!loaded && (
        <div className="absolute inset-0 bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
      )}
      <img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setLoaded(true)}
        onError={() => setHasError(true)}
        className={`${className} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
      />
    </div>
  );
};
