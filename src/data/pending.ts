import { liveQuery } from 'dexie';
import { useEffect, useMemo, useState } from 'react';
import { renameAuthors, unifiedNames } from '../lib/authors';
import { editsBetween, withEdits } from '../lib/pending';
import { plain, splitAuthors } from '../lib/text';
import type { Manga, OwnSeries, PendingManga, PendingSeries, Progress } from '../types';
import { announceLocalChange, readKeptAuthors } from './collection';
import { prepareCovers, storeCover } from './covers';
import { db, type PendingMark } from './db';

/**
 * Series still to read and series being read. They live apart from the
 * collection: two lists that only change when new ones are published, what was
 * added or corrected here, and a few marks with what was decided about each
 * series. Refreshing the lists never loses the rest.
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
  coverImage: series.coverImage ?? '',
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

const allTitles = ({ title, titleEs, titleEn, romaji, names = [] }: Identity) =>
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

/** What tells one series from another. */
export type Identity = Partial<PendingSeries> & Pick<PendingSeries, 'title' | 'authors'>;

/** Whether an entry is that series: they lead to the same page, or share a title and an author. */
function sameMatcher(series: Identity) {
  const titles = new Set(allTitles(series).map(titleKey).filter(Boolean));
  const words = new Set(nameWords(series.authors));
  const authors = plain(series.authors).trim();
  return ({ manga, titles: others, words: otherWords }: CatalogueEntry) =>
    (['url', 'mangadexId', 'mangaupdatesId'] as const).some(
      (fact) => series[fact] && series[fact] === manga.pending[fact]
    ) ||
    (others.some((title) => titles.has(title)) &&
      // Names too short to have words can only be compared whole.
      (otherWords.some((word) => words.has(word)) || plain(manga.authors).trim() === authors));
}

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

export interface PendingState {
  /** Until then, a list that is missing may only be on its way. */
  loaded: boolean;
  /** Whether each list is on this device. Without it, its shelf is not offered. */
  available: { pending: boolean; reading: boolean };
  pending: PendingManga[];
  dropped: PendingManga[];
  reading: PendingManga[];
  /** Authors written in another way elsewhere, or with the surname first, and how they should be. */
  names: Map<string, string>;
  /**
   * The ids of a series wherever it is without having been read. There can be several:
   * it may be on both lists, or have been added here as well.
   */
  findSame: (series: Identity) => string[];
}

function progressOf({ chapter }: PendingSeries, seen: string | undefined): Progress {
  const last = Number(chapter);
  if (seen === undefined || !(last > Number(seen))) return { seen, fresh: 0 };
  // An extra such as 37.5 also counts as one.
  return { seen, fresh: Math.max(1, Math.floor(last) - Math.floor(Number(seen))) };
}

export function usePending(mangas: Manga[]): PendingState {
  const [catalogue, setCatalogue] = useState<PendingSeries[]>([]);
  const [readingList, setReadingList] = useState<PendingSeries[]>([]);
  const [own, setOwn] = useState<OwnSeries[]>([]);
  const [marks, setMarks] = useState<PendingMark[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const fail = (error: unknown) => console.error('[desubase] The pending series could not be read', error);
    const waiting = new Set(['catalogue', 'reading', 'own', 'marks']);
    /** What to do with a list, and the note that it is here. */
    const arrive =
      <T>(name: string, set: (list: T) => void) =>
      (list: T) => {
        set(list);
        waiting.delete(name);
        if (!waiting.size) setLoaded(true);
      };
    const subscriptions = [
      liveQuery(() => db.pending.toArray()).subscribe({
        next: arrive('catalogue', setCatalogue),
        error: fail,
      }),
      liveQuery(() => db.reading.toArray()).subscribe({
        next: arrive('reading', setReadingList),
        error: fail,
      }),
      liveQuery(async () => {
        const series = await db.own.toArray();
        await prepareCovers(series.map(({ coverImage = '' }) => ({ coverImage })));
        return series;
      }).subscribe({ next: arrive('own', setOwn), error: fail }),
      liveQuery(() => db.pendingMarks.toArray()).subscribe({ next: arrive('marks', setMarks), error: fail }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.unsubscribe());
  }, []);

  const [catalogued, listedReading] = useMemo(() => {
    const ownOf = new Map(own.map((series) => [series.id, series]));
    const isKept = ({ id }: PendingSeries) => !ownOf.get(id)?.deleted;
    const complete = (series: PendingSeries) => {
      const mine = ownOf.get(series.id);
      const entry = toEntry(withEdits(series, mine));
      if (mine?.base) entry.manga.added = true;
      return entry;
    };
    const known = new Set(catalogue.map(({ id }) => id));
    const added = own.flatMap(({ id, base }) => (base && !known.has(id) ? [{ ...base, id }] : []));
    return [[...catalogue, ...added].filter(isKept).map(complete), readingList.filter(isKept).map(complete)];
  }, [catalogue, readingList, own]);

  const names = useMemo(() => {
    const authorsOf = ({ manga }: CatalogueEntry) => manga.authors;
    return unifiedNames(
      mangas.map(({ authors }) => authors),
      [...catalogued, ...listedReading].map(authorsOf),
      readKeptAuthors()
    );
  }, [catalogued, listedReading, mangas]);

  const shelves = useMemo(() => {
    /** Each author under one name on every shelf. */
    const named = (manga: PendingManga) => ({ ...manga, authors: renameAuthors(manga.authors, names) });
    const markOf = new Map(marks.map((mark) => [mark.id, mark]));
    const inCollection = new Set(mangas.map((manga) => manga.id));
    const isRead = readMatcher(mangas);
    // Deleting the series from the collection brings it back to the shelf.
    const isDone = (entry: CatalogueEntry) => {
      const mark = markOf.get(entry.manga.id);
      return (
        (mark?.state === 'read' && inCollection.has(mark.series ?? '')) ||
        // One added here on purpose may well be to read it again.
        (!own.some(({ id, base }) => base && id === entry.manga.id) && isRead(entry))
      );
    };
    const pending: PendingManga[] = [];
    const dropped: PendingManga[] = [];
    const reading: PendingManga[] = [];
    // A series can be on both lists, each with an id of its own. Being read wins.
    const pages = new Set<string | undefined>();
    const addReading = ({ manga }: CatalogueEntry) => {
      reading.push({ ...named(manga), progress: progressOf(manga.pending, markOf.get(manga.id)?.chapter) });
      pages.add(manga.pending.url);
    };
    const known = new Set(catalogued.map((entry) => entry.manga.id));
    const catalogueUrls = new Set(catalogued.map((entry) => entry.manga.pending.url));
    const listed = new Set<string>();
    for (const entry of listedReading) {
      const { id, pending: series } = entry.manga;
      const state = markOf.get(id)?.state;
      if (isDone(entry)) continue;
      // One that came from the catalogue is only being read while its mark says so.
      if (known.has(id) && state !== 'reading') continue;
      if (state === 'pending' || state === 'dropped') {
        if (!series.url || !catalogueUrls.has(series.url))
          (state === 'dropped' ? dropped : pending).push(named(entry.manga));
        continue;
      }
      addReading(entry);
      listed.add(id);
    }
    // Begun a moment ago: its chapters arrive with the next update.
    for (const entry of catalogued) {
      const { id, pending: series } = entry.manga;
      if (markOf.get(id)?.state !== 'reading' || listed.has(id) || isDone(entry)) continue;
      if (!series.url || !pages.has(series.url)) addReading(entry);
    }
    for (const entry of catalogued) {
      const { id, pending: series } = entry.manga;
      if (isDone(entry) || (series.url && pages.has(series.url))) continue;
      (markOf.get(id)?.state === 'dropped' ? dropped : pending).push(named(entry.manga));
    }
    const findSame = (series: Identity) => {
      const isSame = sameMatcher(series);
      const unread = [...listedReading, ...catalogued].filter((entry) => !isDone(entry));
      return [...new Set(unread.filter(isSame).map((entry) => entry.manga.id))];
    };
    return {
      findSame,
      available: { pending: catalogued.length > 0, reading: listedReading.length > 0 || reading.length > 0 },
      pending,
      dropped,
      reading,
    };
  }, [catalogued, listedReading, own, marks, mangas, names]);
  return { ...shelves, names, loaded };
}

/* ------------------------------------------------------------------ */
/* Deciding                                                            */
/* ------------------------------------------------------------------ */

/** Takes back what was decided. */
export type Undo = () => Promise<void>;

/** Where the lists put a series while nothing is decided about it. */
export const stateInLists = (isInCatalogue: boolean, isInReading: boolean) =>
  isInReading && !isInCatalogue ? 'reading' : 'pending';

async function putBack(before: Map<string, PendingMark | undefined>) {
  await db.transaction('rw', db.pendingMarks, db.pending, db.reading, async () => {
    for (const [id, mark] of before) {
      const now = await db.pendingMarks.get(id);
      const state = stateInLists(!!(await db.pending.get(id)), !!(await db.reading.get(id)));
      await db.pendingMarks.put({ ...(mark ?? { id, state }), rev: Math.max(Date.now(), (now?.rev ?? 0) + 1) });
    }
  });
  announceLocalChange();
}

async function save(changes: Omit<PendingMark, 'rev'>[]): Promise<Undo> {
  const before = new Map<string, PendingMark | undefined>();
  await db.transaction('rw', db.pendingMarks, async () => {
    for (const change of changes) {
      const previous = await db.pendingMarks.get(change.id);
      before.set(change.id, previous);
      // The chapter stays, in case the series comes back to the shelf.
      const chapter = change.chapter ?? previous?.chapter;
      const rev = Math.max(Date.now(), (previous?.rev ?? 0) + 1);
      await db.pendingMarks.put({ ...change, ...(chapter !== undefined && { chapter }), rev });
    }
  });
  announceLocalChange();
  return () => putBack(before);
}
const mark = (id: string, state: PendingMark['state'], series?: string) => save([{ id, state, series }]);

/** `series` is the one it became in the collection. */
export const markRead = (ids: string[], series: string) =>
  save(ids.map((id) => ({ id, state: 'read' as const, series })));
export const dropPending = (id: string) => mark(id, 'dropped');
export const beginPending = (id: string) => mark(id, 'reading');
/** Back to the series still to read, whether it was dropped or being read. */
export const recoverPending = (id: string) => mark(id, 'pending');
/** Everything out so far has been read. */
export const markUpToDate = (series: PendingSeries[]) =>
  save(series.map(({ id, chapter }) => ({ id, state: 'reading' as const, chapter })));

/** The last chapter read, whichever it is. */
export const markChapter = (id: string, chapter: string) => save([{ id, state: 'reading', chapter }]);

/** Only for the ones added in the app: the others belong to the lists. */
export async function deleteAdded(id: string) {
  const previous = await db.own.get(id);
  await db.own.put({ id, rev: Math.max(Date.now(), (previous?.rev ?? 0) + 1), deleted: true });
  announceLocalChange();
}

/** The facts of a series and its cover, as the form gives them. */
export type PendingInput = Omit<PendingSeries, 'id'> & { coverImage: string };

/** Keeps a series on a shelf. With an `id`, what changes in the one that is already known. */
export async function savePending({ coverImage, ...facts }: PendingInput, shelf?: 'reading' | 'pending', id?: string) {
  const target = id ?? `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  await db.transaction('rw', db.own, db.pending, db.reading, async () => {
    const previous = await db.own.get(target);
    const listed = (await db.reading.get(target)) ?? (await db.pending.get(target));
    const rev = Math.max(Date.now(), (previous?.rev ?? 0) + 1);
    const cover = coverImage ? { coverImage } : { coverImage: previous?.coverImage };
    // The key only holds for the file it was given for.
    const coverKey = cover.coverImage === previous?.coverImage ? previous?.coverKey : undefined;
    if (!listed && !previous?.base) {
      await db.own.put({ id: target, rev, base: facts, ...cover, coverKey });
      return;
    }
    const series = { ...previous?.base, ...listed, id: target } as PendingSeries;
    const edits = editsBetween(series, facts);
    await db.own.put({
      id: target,
      rev,
      base: previous?.base,
      edits,
      volumesBefore: series.volumes,
      ...cover,
      coverKey,
    });
  });
  if (shelf) await mark(target, shelf);
  else announceLocalChange();
}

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
  if (series.coverImage) return series.coverImage;
  if (!series.cover) return '';
  try {
    return await storeCover(await fetchCover(series.id));
  } catch {
    return '';
  }
}
