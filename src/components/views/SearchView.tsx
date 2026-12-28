import { motion } from 'motion/react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { coverSrc } from '../../data/covers';
import { countSeries, useTranslation } from '../../i18n';
import { viewMotion } from '../../lib/motion';
import { buildSearchIndex, searchMangas } from '../../lib/text';
import type { GridColumns, Manga, ViewMode } from '../../types';
import { SeriesCard, SeriesRow } from '../series/SeriesItem';
import { EmptyState } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { SectionBand } from '../ui/SectionBand';

const BATCH = 36;

export interface SearchMemory {
  query: string;
  /** How many results were painted, so that coming back finds the same scroll height. */
  shown: number;
}

interface SearchViewProps {
  mangas: Manga[];
  /** Series still to read. They only appear when something is searched. */
  reading: Manga[];
  pending: Manga[];
  viewMode: ViewMode;
  columns: GridColumns;
  memory: SearchMemory;
  onOpen: (manga: Manga, results: Manga[]) => void;
  /** Takes what was searched to the form. */
  onAdd: (title: string) => void;
}

export function SearchView({ mangas, reading, pending, viewMode, columns, memory, onOpen, onAdd }: SearchViewProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(memory.query);
  const [shown, setShown] = useState(memory.shown);
  // Typing stays immediate; the results follow when there is time to paint them.
  const deferredQuery = useDeferredValue(query);
  const index = useMemo(() => buildSearchIndex(mangas), [mangas]);
  const readingIndex = useMemo(() => buildSearchIndex(reading), [reading]);
  const pendingIndex = useMemo(() => buildSearchIndex(pending), [pending]);
  const read = useMemo(() => searchMangas(index, deferredQuery), [index, deferredQuery]);
  const current = useMemo(
    () => (deferredQuery.trim() ? searchMangas(readingIndex, deferredQuery) : []),
    [readingIndex, deferredQuery]
  );
  const unread = useMemo(
    () => (deferredQuery.trim() ? searchMangas(pendingIndex, deferredQuery) : []),
    [pendingIndex, deferredQuery]
  );
  /** One after the other, as they are seen. */
  const results = useMemo(() => [...read, ...current, ...unread], [read, current, unread]);

  const search = (text: string) => {
    setQuery(text);
    setShown(BATCH);
  };
  useEffect(() => {
    memory.query = query;
    memory.shown = shown;
  }, [memory, query, shown]);

  useEffect(() => {
    // On a touch screen this would open the keyboard over the results.
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }, []);

  const end = useRef<HTMLDivElement>(null);
  const hasMore = shown < results.length;
  useEffect(() => {
    if (!hasMore || !end.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown((n) => n + BATCH), {
      rootMargin: '1400px 0px',
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [hasMore, shown]);

  const latest = useRef(results);
  latest.current = results;
  const open = useMemo(() => (manga: Manga) => onOpen(manga, latest.current), [onOpen]);
  const groups = [
    { name: t('shelfRead'), total: read.length, first: 0, mangas: read.slice(0, shown) },
    {
      name: t('shelfReading'),
      total: current.length,
      first: read.length,
      mangas: current.slice(0, Math.max(0, shown - read.length)),
    },
    {
      name: t('shelfPending'),
      total: unread.length,
      first: read.length + current.length,
      mangas: unread.slice(0, Math.max(0, shown - read.length - current.length)),
    },
  ].filter((group) => group.mangas.length);
  const Item = viewMode === 'grid' ? SeriesCard : SeriesRow;

  return (
    <motion.div {...viewMotion} className="series-view-root ds-view">
      <SectionBand label="03" spokenLabel={t('search')} caption={t('search')} count={countSeries(t, results.length)} />
      <div className="ds-find" role="search">
        <Icon name="search" className="ds-find__i" />
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onChange={(event) => search(event.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('search')}
          className="ds-find__f"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              search('');
              input.current?.focus();
            }}
            className="ds-find__x ui-hover"
            aria-label={t('clear')}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <p className="sr-only" role="status">
        {deferredQuery && countSeries(t, results.length)}
      </p>
      {results.length ? (
        groups.map((group) => (
          <section key={`${viewMode}-${group.first}`}>
            {/* Without a search there are only series read. */}
            {deferredQuery.trim() && (
              <h2 className="ds-lab ds-found">
                {group.name} <b>{group.total}</b>
              </h2>
            )}
            <div
              className={
                viewMode === 'grid' ? `series-grid-container manga-grid-cols-${columns}` : 'series-list-container'
              }
            >
              {group.mangas.map((manga, i) => (
                <Item
                  key={manga.id}
                  manga={manga}
                  cover={coverSrc(manga.coverImage)}
                  index={group.first + i}
                  onOpen={open}
                />
              ))}
            </div>
          </section>
        ))
      ) : (
        <EmptyState
          symbol="search"
          title={t(mangas.length ? 'noMatchTitle' : 'emptyTitle')}
          text={mangas.length ? t('noMatchSearch', { query: deferredQuery.trim() }) : t('emptyText')}
        >
          <button type="button" onClick={() => onAdd(query.trim())} className="ds-main ui-hover">
            {t('addSeries')}
          </button>
          {query && (
            <button type="button" onClick={() => search('')} className="ds-quiet ui-hover">
              {t('clear')}
            </button>
          )}
        </EmptyState>
      )}
      {hasMore && <div ref={end} aria-hidden="true" style={{ height: 1 }} />}
    </motion.div>
  );
}
