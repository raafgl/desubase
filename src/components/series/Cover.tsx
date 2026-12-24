import { useState } from 'react';
import type { Manga } from '../../types';
import { Icon } from '../ui/Icon';

interface CoverProps {
  manga: Manga;
  src: string;
  eager?: boolean;
}

/** The cover, or the title on the section's gradient when there is none to show. */
export function Cover({ manga, src, eager = false }: CoverProps) {
  const [loaded, setLoaded] = useState(false);
  const [failedSrc, setFailedSrc] = useState('');
  const frame =
    'relative w-full h-full overflow-hidden bg-[linear-gradient(165deg,var(--tint-a,#d8c6de),var(--tint-b,#7b75b4))]';

  if (!src || failedSrc === src) {
    return (
      <div className={`${frame} ds-nocover`} aria-hidden="true">
        <Icon name="book" />
        <b>{manga.title}</b>
        <span>{manga.authors}</span>
      </div>
    );
  }
  return (
    <div className={frame}>
      <img
        src={src}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailedSrc(src)}
        className={`w-full h-full object-cover ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity`}
      />
    </div>
  );
}
