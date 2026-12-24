import { liveQuery } from 'dexie';
import { useCallback, useEffect, useState } from 'react';
import { formatAuthors } from '../lib/text';
import type { Manga } from '../types';
import { prepareCovers } from './covers';
import { db } from './db';
import { takeSnapshot } from './snapshots';

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

export type CollectionState =
  { status: 'loading'; mangas: Manga[] } | { status: 'ready'; mangas: Manga[] } | { status: 'error'; mangas: Manga[] };

/** The collection, always current: changes from other tabs and devices arrive on their own. */
export function useCollection() {
  const [state, setState] = useState<CollectionState>({ status: 'loading', mangas: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const subscription = liveQuery(async () => {
      const mangas = await db.mangas.toArray();
      await prepareCovers(mangas);
      return mangas;
    }).subscribe({
      next: (mangas) => setState({ status: 'ready', mangas }),
      error: (error) => {
        console.error('[desubase] The collection could not be read', error);
        setState((previous) => ({ status: 'error', mangas: previous.mangas }));
      },
    });
    return () => subscription.unsubscribe();
  }, [attempt]);

  const retry = useCallback(() => {
    setState((previous) => ({ status: 'loading', mangas: previous.mangas }));
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, retry };
}

/* ------------------------------------------------------------------ */
/* Writing                                                             */
/* ------------------------------------------------------------------ */

const changeListeners = new Set<() => void>();
/** Runs after every change made on this device. */
export const onLocalChange = (listener: () => void) => {
  changeListeners.add(listener);
  return () => void changeListeners.delete(listener);
};

export const announceLocalChange = () => changeListeners.forEach((listener) => listener());

let askedToPersist = false;
/** Asks the browser not to clear the collection when it runs low on space. */
function askToPersist() {
  if (askedToPersist) return;
  askedToPersist = true;
  navigator.storage?.persist?.().catch(() => {});
}

export const revOf = (manga: Pick<Manga, 'rev' | 'updatedAt'> | undefined) =>
  manga ? (manga.rev ?? (Date.parse(manga.updatedAt) || 0)) : 0;

/** The only way to change the collection: all or nothing, with a revision that syncing understands. */
async function commit(puts: Manga[], removedIds: string[]) {
  const now = Date.now();
  await db.transaction('rw', db.mangas, db.tombstones, async () => {
    const previous = await db.mangas.bulkGet(puts.map((manga) => manga.id));
    await db.mangas.bulkPut(puts.map((manga, i) => ({ ...manga, rev: Math.max(now, revOf(previous[i]) + 1) })));
    await db.tombstones.bulkDelete(puts.map((manga) => manga.id));
    await db.mangas.bulkDelete(removedIds);
    await db.tombstones.bulkPut(removedIds.map((id) => ({ id, rev: now })));
  });
  askToPersist();
  announceLocalChange();
}

export const newId = () => `manga_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

export type MangaInput = Omit<Manga, 'id' | 'createdAt' | 'updatedAt' | 'rev'> & { id?: string };

export async function saveManga(input: MangaInput) {
  const now = new Date().toISOString();
  const existing = input.id ? await db.mangas.get(input.id) : undefined;
  const manga: Manga = {
    ...existing,
    ...input,
    id: input.id ?? newId(),
    authors: formatAuthors(input.authors),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await commit([manga], []);
  return manga;
}

export const deleteManga = (id: string) => commit([], [id]);

export async function deleteEverything() {
  await takeSnapshot('delete');
  await commit([], (await db.mangas.toCollection().primaryKeys()) as string[]);
}

export const addMangas = (mangas: Manga[]) => commit(mangas, []);

const withoutRev = ({ rev: _rev, ...manga }: Manga) => JSON.stringify(manga, Object.keys(manga).sort());

/** Leaves the collection exactly as `mangas`, touching only what is different. */
export async function replaceCollection(mangas: Manga[]) {
  const current = new Map((await db.mangas.toArray()).map((manga) => [manga.id, manga]));
  const keep = new Set(mangas.map((manga) => manga.id));
  const changed = mangas.filter((manga) => {
    const existing = current.get(manga.id);
    return !existing || withoutRev(existing) !== withoutRev(manga);
  });
  await commit(
    changed,
    [...current.keys()].filter((id) => !keep.has(id))
  );
}

export async function restoreSnapshot(fileName: string) {
  const snapshot = await db.backups.get(fileName);
  if (!snapshot) throw new Error('missing');
  const mangas: Manga[] = JSON.parse(snapshot.data);
  if (!Array.isArray(mangas)) throw new Error('invalid');
  await takeSnapshot('restore');
  await replaceCollection(mangas);
}

/* ------------------------------------------------------------------ */
/* Maintenance                                                         */
/* ------------------------------------------------------------------ */

/** Series whose authors are joined with "y", "&" or "and" instead of commas. */
export const findUnformattedAuthors = (mangas: Manga[]) =>
  mangas
    .map((manga) => ({ manga, proposed: formatAuthors(manga.authors) }))
    .filter(({ manga, proposed }) => proposed && proposed !== manga.authors.trim());

export async function formatAllAuthors() {
  const pending = findUnformattedAuthors(await db.mangas.toArray());
  if (!pending.length) return 0;
  await takeSnapshot('maintenance');
  const updatedAt = new Date().toISOString();
  await commit(
    pending.map(({ manga, proposed }) => ({ ...manga, authors: proposed, updatedAt })),
    []
  );
  return pending.length;
}
