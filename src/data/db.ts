import Dexie, { type Table } from 'dexie';
import type { Manga } from '../types';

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
  itemCount: number;
  sizeBytes: number;
  /** Absent in copies made before automatic snapshots existed. */
  reason?: SnapshotReason;
  /** JSON array of series. */
  data: string;
}

/** Remembers a deletion, so a device that still has the series does not bring it back. */
export interface Tombstone {
  id: string;
  rev: number;
}

class CollectionDatabase extends Dexie {
  mangas!: Table<Manga, string>;
  backups!: Table<SnapshotRecord, string>;
  covers!: Table<CoverRecord, string>;
  tombstones!: Table<Tombstone, string>;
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
  }
}

export const db = new CollectionDatabase();

export const getMeta = async <T>(key: string) => (await db.meta.get(key))?.value as T | undefined;
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value });
export const clearMeta = (key: string) => db.meta.delete(key);
