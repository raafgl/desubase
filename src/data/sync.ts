import type { Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import type { Manga, OwnSeries } from '../types';
import { onLocalChange, revOf } from './collection';
import { coverHash, hashBlob, storeCover } from './covers';
import { db, getMeta, setMeta } from './db';
import { setCoverSource } from './pending';
import { inParallel, openClaudeStore } from './remote/claude';
import {
  clearGithubConfig,
  type GithubConfig,
  openGithubStore,
  readGithubConfig,
  saveGithubConfig,
} from './remote/github';
import {
  type ListName,
  LookupError,
  type PendingStore,
  RemoteError,
  type RemoteDoc,
  type RemoteStore,
  type SyncProblem,
} from './remote/types';
import { dayIn } from '../lib/days';
import { takeSnapshot } from './snapshots';

/**
 * Keeps this device and the store in step. For every series the newest
 * revision wins, deletions included, so devices can work offline and in any
 * order. Without a store the app is simply a local one.
 */
export interface SyncState {
  /** `off`: no store. `unavailable`: there is one, but it cannot be reached now. */
  status: 'off' | 'syncing' | 'synced' | 'unavailable' | 'problem';
  place?: 'claude' | 'github';
  repository?: string;
  /** The day the key stops working, when it is known. */
  keyExpires?: string;
  problem?: SyncProblem;
  /** Covers still to upload or download. */
  progress?: { done: number; total: number };
}

let state: SyncState = { status: 'off' };
const listeners = new Set<() => void>();
function update(next: Partial<SyncState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}
export const useSyncState = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => state
  );

/* ------------------------------------------------------------------ */
/* One round                                                           */
/* ------------------------------------------------------------------ */

const COVER_BATCH = 20;

/** Applies what is newer in the store. */
async function merge(docs: RemoteDoc[]) {
  await db.transaction('rw', db.mangas, db.tombstones, async () => {
    const ids = docs.map((doc) => doc.id);
    const [mangas, tombstones] = await Promise.all([db.mangas.bulkGet(ids), db.tombstones.bulkGet(ids)]);
    const puts: Manga[] = [];
    const deletions: RemoteDoc[] = [];
    docs.forEach((doc, i) => {
      if (doc.rev <= Math.max(revOf(mangas[i]), tombstones[i]?.rev ?? 0)) return;
      if (doc.manga) puts.push({ ...doc.manga, id: doc.id, rev: doc.rev });
      else if (mangas[i]) deletions.push(doc);
    });
    if (puts.length) {
      await db.mangas.bulkPut(puts);
      await db.tombstones.bulkDelete(puts.map((manga) => manga.id));
    }
    if (deletions.length) {
      await db.mangas.bulkDelete(deletions.map((doc) => doc.id));
      await db.tombstones.bulkPut(deletions.map(({ id, rev }) => ({ id, rev })));
    }
  });
}

/** Sends what is newer here, covers first so that no device meets a series without its file. */
async function send(store: RemoteStore, docs: RemoteDoc[]) {
  const remote = new Map(docs.map((doc) => [doc.id, doc]));
  const deletions = (await db.tombstones.toArray())
    .filter(({ id, rev }) => remote.has(id) && remote.get(id)!.rev < rev)
    .map(({ id, rev }): RemoteDoc => ({ id, rev }));
  if (deletions.length) await store.push(deletions);

  const pending = (await db.mangas.toArray()).filter((manga) => {
    // Its cover has not been moved to a file of its own yet.
    if (manga.coverImage?.startsWith('data:')) return false;
    const doc = remote.get(manga.id);
    return !doc || doc.rev < revOf(manga) || (!!coverHash(manga.coverImage) && !doc.coverKey && !storeIsFull);
  });
  for (let i = 0; i < pending.length; i += COVER_BATCH) {
    if (pending.length > COVER_BATCH) update({ progress: { done: i, total: pending.length } });
    const batch = pending.slice(i, i + COVER_BATCH);
    const hashes = [...new Set(batch.map((manga) => coverHash(manga.coverImage)).filter((h): h is string => !!h))];
    const covers = (await db.covers.bulkGet(hashes)).filter((cover) => !!cover);
    const keys = new Map(covers.filter((c) => c.remote?.[store.name]).map((c) => [c.hash, c.remote![store.name]]));
    const missing = covers.filter((cover) => !keys.has(cover.hash));
    if (missing.length && !storeIsFull) {
      try {
        for (const [hash, key] of await store.uploadCovers(missing)) {
          keys.set(hash, key);
          const cover = await db.covers.get(hash);
          await db.covers.update(hash, { remote: { ...cover?.remote, [store.name]: key } });
        }
      } catch (error) {
        // Series still travel when there is no room left for images.
        if (!(error instanceof RemoteError && error.problem === 'full')) throw error;
        storeIsFull = true;
      }
    }
    await store.push(
      batch.map((manga) => {
        const { rev: _rev, ...data } = manga;
        const hash = coverHash(manga.coverImage);
        return {
          id: manga.id,
          rev: revOf(manga),
          manga: data,
          coverKey: hash ? (keys.get(hash) ?? remote.get(manga.id)?.coverKey) : undefined,
        };
      })
    );
  }
}
let storeIsFull = false;

async function fetchCovers(store: RemoteStore, docs: { coverImage?: string; coverKey?: string }[]) {
  const have = new Set((await db.covers.toCollection().primaryKeys()) as string[]);
  const wanted = new Map<string, string>();
  for (const doc of docs) {
    const hash = coverHash(doc.coverImage);
    if (hash && doc.coverKey && !have.has(hash)) wanted.set(hash, doc.coverKey);
  }
  let done = 0;
  await inParallel([...wanted], 6, async ([hash, key]) => {
    try {
      const blob = await store.downloadCover(hash, key);
      if ((await hashBlob(blob)) === hash) await storeCover(blob, { [store.name]: key });
    } catch {
      // The next round tries again.
    }
    if (wanted.size > COVER_BATCH) update({ progress: { done: ++done, total: wanted.size } });
  });
}

const LIST_KEYS: Record<ListName, string> = { pending: 'pending:catalogue', reading: 'pending:reading' };

/** Brings what is newer there and returns what is newer here. */
async function mergeNewest<T extends { id: string; rev: number }>(table: Table<T, string>, docs: T[]) {
  const remote = new Map(docs.map((doc) => [doc.id, doc]));
  return db.transaction('rw', table, async () => {
    const local = new Map((await table.toArray()).map((doc) => [doc.id, doc]));
    await table.bulkPut(docs.filter((doc) => doc.rev > (local.get(doc.id)?.rev ?? 0)));
    return [...local.values()].filter((doc) => doc.rev > (remote.get(doc.id)?.rev ?? 0));
  });
}

/** Uploads the covers these series still have only here, and says where each one is. */
async function withCoverKeys(store: RemoteStore, series: OwnSeries[]) {
  const hashes = series.filter((own) => !own.coverKey).map((own) => coverHash(own.coverImage));
  const covers = (await db.covers.bulkGet(hashes.filter((hash): hash is string => !!hash))).filter((cover) => !!cover);
  if (!covers.length) return series;
  const keys = await store.uploadCovers(covers);
  return series.map((own) => ({ ...own, coverKey: own.coverKey ?? keys.get(coverHash(own.coverImage) ?? '') }));
}

/** The lists only come down. The rest goes both ways, the newest one winning. */
async function syncPending(remote: RemoteStore, store: PendingStore) {
  const { marks, own, lists } = await store.pull({
    pending: await getMeta<string>(LIST_KEYS.pending),
    reading: await getMeta<string>(LIST_KEYS.reading),
  });
  for (const name of Object.keys(lists) as ListName[]) {
    const { version, items } = lists[name]!;
    const table = db[name];
    await db.transaction('rw', table, db.meta, async () => {
      await table.clear();
      await table.bulkPut(items);
      await setMeta(LIST_KEYS[name], version);
    });
  }
  const changes = {
    marks: await mergeNewest(db.pendingMarks, marks),
    own: await withCoverKeys(remote, await mergeNewest(db.own, own)),
  };
  if (changes.marks.length || changes.own.length) await store.push(changes);
  await fetchCovers(remote, own);
}

/** With the app open in two tabs, only one of them talks to the store at a time. */
const exclusively = <T>(task: () => Promise<T>) =>
  navigator.locks ? navigator.locks.request('desubase-sync', task) : task();

/* ------------------------------------------------------------------ */
/* When to run                                                         */
/* ------------------------------------------------------------------ */

let store: RemoteStore | null = null;
let running: Promise<void> | null = null;
let again = false;
let timer = 0;
let failures = 0;
let stopListening = () => {};
/** Tells `startSync` how many series the store had. Covers may still be travelling. */
let announceMerge: (count: number) => void = () => {};

async function round(current: RemoteStore) {
  update({ status: 'syncing', problem: undefined });
  try {
    await exclusively(async () => {
      const docs = await current.pull();
      const joinedKey = `joined:${current.name}`;
      if (!(await getMeta(joinedKey))) {
        // The first meeting of two collections joins them: keep a copy of how this one was.
        await takeSnapshot('sync');
        await setMeta(joinedKey, true);
      }
      await merge(docs);
      announceMerge(docs.length);
      await send(current, docs);
      if (current.pending) await syncPending(current, current.pending);
      await fetchCovers(
        current,
        docs.map(({ manga, coverKey }) => ({ coverImage: manga?.coverImage, coverKey }))
      );
    });
    failures = 0;
    update(
      storeIsFull
        ? { status: 'problem', problem: 'full', progress: undefined }
        : { status: 'synced', progress: undefined }
    );
  } catch (error) {
    announceMerge(0);
    if (error instanceof RemoteError) {
      update({ status: 'problem', problem: error.problem, progress: undefined });
      return;
    }
    console.warn('[desubase] Sync will retry', error);
    update({ status: 'unavailable', progress: undefined });
    schedule(Math.min(300_000, 5_000 * 2 ** failures++));
  }
}

/** Runs a round now, or right after the one in progress. */
export function syncNow(): Promise<void> {
  if (!store) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  clearTimeout(timer);
  const current = store;
  running = (async () => {
    do {
      again = false;
      await round(current);
    } while (again && store === current && state.status === 'synced');
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Whether this device has where to ask about a link. */
export const canLookUp = () => !!store?.lookUp;
/** Everything about the series of a link, asked where this device syncs. */
export async function lookUpLink(url: string) {
  if (!store?.lookUp) throw new LookupError('failed');
  return store.lookUp(url);
}

function schedule(delay: number) {
  clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(), delay);
}

function connect(next: RemoteStore, info: Partial<SyncState>) {
  disconnect();
  store = next;
  storeIsFull = false;
  failures = 0;
  update({ status: 'syncing', problem: undefined, ...info });
  setCoverSource(next.pending?.downloadCover ?? null);
  const offRemote = next.subscribe(() => schedule(400));
  const offLocal = onLocalChange(() => schedule(1_500));
  stopListening = () => {
    offRemote();
    offLocal();
  };
  return syncNow();
}

function disconnect() {
  stopListening();
  stopListening = () => {};
  clearTimeout(timer);
  store = null;
  setCoverSource(null);
  update({
    status: 'off',
    place: undefined,
    repository: undefined,
    keyExpires: undefined,
    problem: undefined,
    progress: undefined,
  });
}

const connectConfig = (config: GithubConfig) =>
  connect(openGithubStore(config), {
    place: 'github',
    repository: `${config.owner}/${config.repo}`,
    keyExpires: config.expires,
  });

/** Finds this device's store, if it has one. Resolves with how many series it brought, before their covers. */
export async function startSync(): Promise<number> {
  const merged = new Promise<number>((resolve) => {
    announceMerge = resolve;
  });
  try {
    if (window.claude) {
      const claude = await openClaudeStore();
      if (!claude) return 0;
      void connect(claude, { place: 'claude' });
    } else {
      const config = readGithubConfig();
      if (!config) return 0;
      void connectConfig(config);
    }
    return await merged;
  } catch (error) {
    console.warn('[desubase] Sync could not start', error);
    return 0;
  }
}

/** Checks the key against the repository before keeping it. Throws a RemoteError the form can explain. */
export async function connectGithub(key: GithubConfig) {
  await openGithubStore(key).check();
  // The app asks GitHub for keys that last a year.
  const config = { ...key, expires: key.expires ?? dayIn(365) };
  saveGithubConfig(config);
  void connectConfig(config);
}

/** What someone says about the key, when it was made with another date. */
export function setKeyExpiry(expires: string | undefined) {
  const config = readGithubConfig();
  if (!config) return;
  saveGithubConfig({ ...config, expires });
  update({ keyExpires: expires });
}

/** Forgets the key on this device. The collection stays, here and in the repository. */
export function disconnectGithub() {
  clearGithubConfig();
  disconnect();
}
