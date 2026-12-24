import { liveQuery } from 'dexie';
import { useEffect, useMemo, useState } from 'react';
import { plain, splitAuthors } from '../lib/text';
import type { Manga, PendingManga, PendingSeries, Progress } from '../types';
import { announceLocalChange } from './collection';
import { storeCover } from './covers';
import { db, type PendingMark } from './db';

/**
 * Series still to read and series being read. They live apart from the
 * collection: two lists that only change when new ones are published, and a few
 * marks with what was decided about each series. Refreshing the lists never
 * loses the marks.
 */

/** Dressed as a series of the collection, so that grid, list, detail and search can show it. */
const toManga = (series: PendingSeries): PendingManga => ({
  id: series.id,
  title: series.title,
  originalTitle: [series.titleEs, series.titleEn, series.romaji, ...(series.names ?? [])].filter(Boolean).join(' · '),
  authors: series.authors,
  volumes: series.volumes,
  readingYear: 0,
  score: 0,
  coverImage: '',
  demography: series.demography,
  publisher: series.publisher,
  publicationYear: series.year,
  createdAt: '',
  updatedAt: '',
  pending: series,
});

/* ------------------------------------------------------------------ */
/* What is already in the collection                                   */
/* ------------------------------------------------------------------ */

const titleKey = (title: string) =>
  plain(title)
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]/gu, '');
/** Loose words of the names: the same person is written "Kouji Kumeta", "KUMETA Koji", "Mapollo3"… */
const nameWords = (authors: string) =>
  splitAuthors(authors)
    .flatMap((name) => plain(name).split(/[^\p{L}]+/u))
    .filter((word) => word.length > 2);

const allTitles = ({ title, titleEs, titleEn, romaji, names = [] }: PendingSeries) =>
  [title, titleEs, titleEn, romaji, ...names].filter((name): name is string => !!name);

interface CatalogueEntry {
  manga: PendingManga;
  titles: string[];
  words: string[];
}

const toEntry = (series: PendingSeries): CatalogueEntry => ({
  manga: toManga(series),
  titles: [...new Set(allTitles(series).map(titleKey).filter(Boolean))],
  words: nameWords(series.authors),
});

/** Finds series read by any of their titles, as long as they share an author. */
function readMatcher(mangas: Manga[]) {
  const byTitle = new Map<string, Set<string>>();
  for (const manga of mangas) {
    const key = titleKey(manga.title);
    if (key) byTitle.set(key, new Set([...(byTitle.get(key) ?? []), ...nameWords(manga.authors)]));
  }
  return ({ titles, words }: CatalogueEntry) =>
    titles.some((title) => {
      const authors = byTitle.get(title);
      return !!authors && words.some((word) => authors.has(word));
    });
}

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

export interface PendingState {
  /** Whether each list is on this device. Without it, its shelf is not offered. */
  available: { pending: boolean; reading: boolean };
  pending: PendingManga[];
  dropped: PendingManga[];
  reading: PendingManga[];
}

function progressOf({ chapter }: PendingSeries, seen: string | undefined): Progress {
  const last = Number(chapter);
  if (seen === undefined || !(last > Number(seen))) return { seen, fresh: 0 };
  // An extra such as 37.5 also counts as one.
  return { seen, fresh: Math.max(1, Math.floor(last) - Math.floor(Number(seen))) };
}

export function usePending(mangas: Manga[]): PendingState {
  const [catalogue, setCatalogue] = useState<CatalogueEntry[]>([]);
  const [readingList, setReadingList] = useState<CatalogueEntry[]>([]);
  const [marks, setMarks] = useState<PendingMark[]>([]);

  useEffect(() => {
    const fail = (error: unknown) => console.error('[desubase] The pending series could not be read', error);
    const subscriptions = [
      liveQuery(() => db.pending.toArray()).subscribe({
        next: (series) => setCatalogue(series.map(toEntry)),
        error: fail,
      }),
      liveQuery(() => db.reading.toArray()).subscribe({
        next: (series) => setReadingList(series.map(toEntry)),
        error: fail,
      }),
      liveQuery(() => db.pendingMarks.toArray()).subscribe({ next: setMarks, error: fail }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.unsubscribe());
  }, []);

  return useMemo(() => {
    const markOf = new Map(marks.map((mark) => [mark.id, mark]));
    const inCollection = new Set(mangas.map((manga) => manga.id));
    const isRead = readMatcher(mangas);
    // Deleting the series from the collection brings it back to the shelf.
    const isDone = (entry: CatalogueEntry) => {
      const mark = markOf.get(entry.manga.id);
      return (mark?.state === 'read' && inCollection.has(mark.series ?? '')) || isRead(entry);
    };
    const pending: PendingManga[] = [];
    const dropped: PendingManga[] = [];
    const reading: PendingManga[] = [];
    // A series can be on both lists, each with an id of its own. Being read wins.
    const pages = new Set<string | undefined>();
    const addReading = ({ manga }: CatalogueEntry) => {
      reading.push({ ...manga, progress: progressOf(manga.pending, markOf.get(manga.id)?.chapter) });
      pages.add(manga.pending.url);
    };
    const catalogued = new Set(catalogue.map((entry) => entry.manga.id));
    const listed = new Set<string>();
    for (const entry of readingList) {
      const { id } = entry.manga;
      // One that came from the catalogue is only being read while its mark says so.
      if (isDone(entry) || (catalogued.has(id) && markOf.get(id)?.state !== 'reading')) continue;
      addReading(entry);
      listed.add(id);
    }
    // Begun a moment ago: its chapters arrive with the next update.
    for (const entry of catalogue) {
      const { id, pending: series } = entry.manga;
      if (markOf.get(id)?.state !== 'reading' || listed.has(id) || isDone(entry)) continue;
      if (!series.url || !pages.has(series.url)) addReading(entry);
    }
    for (const entry of catalogue) {
      const { id, pending: series } = entry.manga;
      if (isDone(entry) || (series.url && pages.has(series.url))) continue;
      (markOf.get(id)?.state === 'dropped' ? dropped : pending).push(entry.manga);
    }
    return {
      available: { pending: catalogue.length > 0, reading: readingList.length > 0 || reading.length > 0 },
      pending,
      dropped,
      reading,
    };
  }, [catalogue, readingList, marks, mangas]);
}

/* ------------------------------------------------------------------ */
/* Deciding                                                            */
/* ------------------------------------------------------------------ */

async function save(changes: Omit<PendingMark, 'rev'>[]) {
  await db.transaction('rw', db.pendingMarks, async () => {
    for (const change of changes) {
      const previous = await db.pendingMarks.get(change.id);
      // The chapter stays, in case the series comes back to the shelf.
      const chapter = change.chapter ?? previous?.chapter;
      const rev = Math.max(Date.now(), (previous?.rev ?? 0) + 1);
      await db.pendingMarks.put({ ...change, ...(chapter !== undefined && { chapter }), rev });
    }
  });
  announceLocalChange();
}
const mark = (id: string, state: PendingMark['state'], series?: string) => save([{ id, state, series }]);

/** `series` is the one it became in the collection. */
export const markRead = (id: string, series: string) => mark(id, 'read', series);
export const dropPending = (id: string) => mark(id, 'dropped');
export const beginPending = (id: string) => mark(id, 'reading');
/** Back to the series still to read, whether it was dropped or being read. */
export const recoverPending = (id: string) => mark(id, 'pending');
/** Everything out so far has been read. */
export const markUpToDate = (series: PendingSeries[]) =>
  save(series.map(({ id, chapter }) => ({ id, state: 'reading' as const, chapter })));

/* ------------------------------------------------------------------ */
/* Covers                                                              */
/* ------------------------------------------------------------------ */

type Download = (id: string) => Promise<Blob>;
let download: Download | null = null;
/** Object URLs of the covers seen in this visit. */
const urls = new Map<string, string>();
const loading = new Map<string, Promise<string>>();
const waiting: (() => void)[] = [];
let busy = 0;
const LIMIT = 6;

const sourceListeners = new Set<() => void>();
/** The sync store says where covers come from; without one, only those already here can be shown. */
export function setCoverSource(next: Download | null) {
  download = next;
  if (next) sourceListeners.forEach((listener) => listener());
}

async function fetchCover(id: string) {
  const known = await db.pendingCovers.get(id);
  if (known) return known.blob;
  if (!download) throw new Error('no store');
  if (busy >= LIMIT) await new Promise<void>((resume) => waiting.push(resume));
  busy++;
  try {
    // Stores answer with a type of their own.
    const blob = new Blob([await (await download(id)).arrayBuffer()], { type: 'image/webp' });
    await db.pendingCovers.put({ id, blob });
    return blob;
  } finally {
    busy--;
    waiting.shift()?.();
  }
}

function loadCover(id: string) {
  let task = loading.get(id);
  if (!task) {
    task = fetchCover(id)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        urls.set(id, url);
        return url;
      })
      .finally(() => loading.delete(id));
    loading.set(id, task);
  }
  return task;
}

/** Address of a cover once `wanted`. It is downloaded the first time and then kept on this device. */
export function usePendingCover(series: PendingSeries | undefined, wanted: boolean) {
  const id = series?.cover ? series.id : '';
  const [, refresh] = useState(0);
  const [failed, setFailed] = useState(false);
  const src = urls.get(id) ?? '';
  useEffect(() => {
    if (!id || !wanted || urls.has(id)) return;
    let active = true;
    const load = () => {
      loadCover(id).then(
        () => active && refresh((n) => n + 1),
        () => active && setFailed(true)
      );
    };
    const retry = () => {
      setFailed(false);
      load();
    };
    load();
    sourceListeners.add(retry);
    return () => {
      active = false;
      sourceListeners.delete(retry);
    };
  }, [id, wanted]);
  return { src, busy: !!id && !src && !failed };
}

/** Copies the cover to the collection's own ones. Empty when there is none or it cannot be reached. */
export async function adoptCover(series: PendingSeries) {
  if (!series.cover) return '';
  try {
    return await storeCover(await fetchCover(series.id));
  } catch {
    return '';
  }
}
