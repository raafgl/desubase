import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import type { Manga, OwnSeries } from '../types';
import { db, type PendingMark, type SnapshotReason, type SnapshotRecord } from './db';

const KEEP = 10;
const DAY = 86_400_000;

export type SnapshotInfo = Omit<SnapshotRecord, 'data'>;

/** What was decided, added or corrected about the series of "Leyendo" and "Pendientes". */
export interface Decisions {
  marks: PendingMark[];
  own: OwnSeries[];
}

export async function readDecisions(): Promise<Decisions> {
  const [marks, own] = await Promise.all([db.pendingMarks.toArray(), db.own.toArray()]);
  return { marks, own };
}

/** Copies made before they had the three shelves are only a list of series read. */
export function parseSnapshot(data: string): { mangas: Manga[]; decisions?: Decisions } {
  const saved: Manga[] | ({ mangas: Manga[] } & Decisions) = JSON.parse(data);
  if (Array.isArray(saved)) return { mangas: saved };
  if (!Array.isArray(saved?.mangas)) throw new Error('invalid');
  return { mangas: saved.mangas, decisions: { marks: saved.marks, own: saved.own } };
}

const isManual = (snapshot: SnapshotInfo) => (snapshot.reason ?? 'manual') === 'manual';

/** Saves the three shelves as they are now. Returns false when there was nothing new to save. */
export async function takeSnapshot(reason: SnapshotReason) {
  const mangas = await db.mangas.toArray();
  const decisions = await readDecisions();
  if (!mangas.length && !decisions.marks.length && !decisions.own.length) return false;
  const data = JSON.stringify({ mangas, ...decisions });
  const latest = await db.backups.orderBy('createdAt').last();
  if (reason !== 'manual' && latest?.data === data) return false;

  const createdAt = new Date().toISOString();
  await db.backups.put({
    fileName: `manga_backup_${createdAt.replace(/[:.]/g, '-')}.json`,
    createdAt,
    itemCount: mangas.length,
    complete: true,
    sizeBytes: data.length,
    reason,
    data,
  });

  // Manual and automatic copies are counted apart, so the automatic ones never push out yours.
  const all = await db.backups.orderBy('createdAt').reverse().toArray();
  const surplus = [all.filter(isManual), all.filter((snapshot) => !isManual(snapshot))].flatMap((kind) =>
    kind.slice(KEEP)
  );
  await db.backups.bulkDelete(surplus.map((snapshot) => snapshot.fileName));
  return true;
}

/** One automatic copy a day, if the collection has changed since the last one. */
export async function takeDailySnapshot() {
  const latest = await db.backups.orderBy('createdAt').last();
  if (!latest || Date.now() - Date.parse(latest.createdAt) > DAY) await takeSnapshot('daily');
}

export function useSnapshots() {
  const [snapshots, setSnapshots] = useState<SnapshotInfo[]>([]);
  useEffect(() => {
    const subscription = liveQuery(async () => {
      const list: SnapshotInfo[] = [];
      await db.backups
        .orderBy('createdAt')
        .reverse()
        .each(({ data: _data, ...info }) => list.push(info));
      return list;
    }).subscribe({ next: setSnapshots, error: () => setSnapshots([]) });
    return () => subscription.unsubscribe();
  }, []);
  return snapshots;
}
