import { useEffect, useRef, useState } from 'react';
import { usePendingCover } from '../../data/pending';
import { pendingOf } from '../../lib/pending';
import type { Manga, PendingSeries } from '../../types';
import { Icon } from '../ui/Icon';

interface CoverProps {
  manga: Manga;
  src: string;
  eager?: boolean;
  /** On its way: the frame waits without the title. */
  busy?: boolean;
}

const FRAME =
  'relative w-full h-full overflow-hidden bg-[linear-gradient(165deg,var(--tint-a,#d8c6de),var(--tint-b,#7b75b4))]';

function CoverImage({ manga, src, eager = false, busy = false }: CoverProps) {
  const [loaded, setLoaded] = useState(false);
  const [failedSrc, setFailedSrc] = useState('');

  if (busy) return <div className={FRAME} aria-hidden="true" />;
  if (!src || failedSrc === src) {
    return (
      <div className={`${FRAME} ds-nocover`} aria-hidden="true">
        <Icon name="book" />
        <b>{manga.title}</b>
        <span>{manga.authors}</span>
      </div>
    );
  }
  return (
    <div className={FRAME}>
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

/** Covers of pending series are only fetched when they are about to be seen. */
function PendingCover({ series, ...props }: CoverProps & { series: PendingSeries }) {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!!props.eager);
  useEffect(() => {
    if (near || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: '600px 0px',
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [near]);
  return (
    <div ref={frame} className="w-full h-full">
      <CoverImage {...props} {...usePendingCover(series, near)} />
    </div>
  );
}

/** The cover, or the title on the section's gradient when there is none to show. */
export function Cover(props: CoverProps) {
  const series = pendingOf(props.manga);
  return series && !series.coverImage ? <PendingCover {...props} series={series} /> : <CoverImage {...props} />;
}
