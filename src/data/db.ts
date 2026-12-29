import Dexie, { type Table } from 'dexie';
import type { Manga, OwnSeries, PendingSeries } from '../types';

export interface CoverRecord {
  hash: string;
  blob: Blob;
  addedAt: number;
  /** Where each sync store keeps this file: store name → key. */
  remote?: Record<string, string>;
}

export type SnapshotReason = 'manual' | 'daily' | 'import' | 'restore' | 'delete' | 'maintenance' | 'sync';

export interface SnapshotRecord {
  fileName: string;
  createdAt: string;
  /** Series read. */
  itemCount: number;
  sizeBytes: number;
  /** Absent in copies made before automatic snapshots existed. */
  reason?: SnapshotReason;
  /** Whether it has the three shelves. Older copies only have the series read. */
  complete?: boolean;
  /** JSON. Read it with `parseSnapshot`. */
  data: string;
}

/** Remembers a deletion, so a device that still has the series does not bring it back. */
export interface Tombstone {
  id: string;
  rev: number;
}

/** What was decided about a pending series; the newest one wins when syncing. */
export interface PendingMark {
  id: string;
  /** `pending` cancels an earlier decision. */
  state: 'read' | 'dropped' | 'pending' | 'reading';
  /** The series of the collection it became, when it has been read. */
  series?: string;
  /** The last chapter read, while it is being read. */
  chapter?: string;
  rev: number;
}

class CollectionDatabase extends Dexie {
  mangas!: Table<Manga, string>;
  backups!: Table<SnapshotRecord, string>;
  covers!: Table<CoverRecord, string>;
  tombstones!: Table<Tombstone, string>;
  pending!: Table<PendingSeries, string>;
  reading!: Table<PendingSeries, string>;
  pendingMarks!: Table<PendingMark, string>;
  own!: Table<OwnSeries, string>;
  pendingCovers!: Table<{ id: string; blob: Blob }, string>;
  meta!: Table<{ key: string; value: unknown }, string>;

  constructor() {
    // The name and the first versions match the app's earlier releases, so existing collections open as they are.
    super('MangaDatabase');
    this.version(1).stores({
      mangas: 'id, title, authors, readingYear, score',
      backups: 'fileName, createdAt',
    });
    this.version(3).stores({});
    this.version(4).stores({ covers: 'hash', tombstones: 'id', meta: 'key' });
    this.version(5).stores({ pending: 'id', pendingMarks: 'id', pendingCovers: 'id' });
    this.version(6).stores({ reading: 'id' });
    this.version(7).stores({ own: 'id' });
  }
}

export const db = new CollectionDatabase();

export const getMeta = async <T>(key: string) => (await db.meta.get(key))?.value as T | undefined;
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value });
export const clearMeta = (key: string) => db.meta.delete(key);
