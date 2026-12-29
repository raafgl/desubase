import type { OwnSeries } from '../types';
import { announceLocalChange, replaceCollection } from './collection';
import { db, type PendingMark } from './db';
import { stateInLists } from './pending';
import { type Decisions, parseSnapshot, takeSnapshot } from './snapshots';

/** The same, whatever the order of the fields. */
const same = (a: object | undefined, b: object) => {
  const text = (value: object) => JSON.stringify({ ...value, rev: 0 }, Object.keys({ ...value, rev: 0 }).sort());
  return !!a && text(a) === text(b);
};

/** `same` for series: their facts are objects of their own. */
const sameOwn = (a: OwnSeries | undefined, b: OwnSeries) =>
  !!a &&
  JSON.stringify([a.base, a.edits, a.volumesBefore, a.coverImage, a.deleted]) ===
    JSON.stringify([b.base, b.edits, b.volumesBefore, b.coverImage, b.deleted]);

/**
 * Leaves "Leyendo" and "Pendientes" as they were. Everything it changes gets a
 * new revision, so that the other devices follow. Series added since then stay:
 * nothing else keeps them.
 */
export async function restoreDecisions({ marks, own }: Decisions) {
  await db.transaction('rw', [db.pendingMarks, db.own, db.pending, db.reading], async () => {
    const now = Date.now();
    const revAfter = (previous: { rev: number } | undefined) => Math.max(now, (previous?.rev ?? 0) + 1);
    const localMarks = new Map((await db.pendingMarks.toArray()).map((mark) => [mark.id, mark]));
    const localOwn = new Map((await db.own.toArray()).map((series) => [series.id, series]));
    const catalogue = new Set((await db.pending.toCollection().primaryKeys()) as string[]);
    const reading = new Set((await db.reading.toCollection().primaryKeys()) as string[]);
    const savedOwn = new Set(own.map(({ id }) => id));
    const savedMarks = new Set(marks.map(({ id }) => id));

    const nextOwn = own
      .filter((series) => !sameOwn(localOwn.get(series.id), series))
      .map((series) => ({ ...series, rev: revAfter(localOwn.get(series.id)) }));
    const nextMarks = marks
      .filter((mark) => !same(localMarks.get(mark.id), mark))
      .map((mark) => ({ ...mark, rev: revAfter(localMarks.get(mark.id)) }));

    const addedSince = new Set<string>();
    for (const [id, series] of localOwn) {
      if (savedOwn.has(id)) continue;
      if (series.base) addedSince.add(id);
      // It had no corrections then.
      else if (series.edits || series.coverImage) nextOwn.push({ id, rev: revAfter(series) });
    }
    for (const [id, mark] of localMarks) {
      if (savedMarks.has(id) || addedSince.has(id)) continue;
      // Nothing had been decided about it: it was where the lists put it.
      const undecided: PendingMark = {
        id,
        state: stateInLists(catalogue.has(id), reading.has(id)),
        rev: revAfter(mark),
      };
      if (!same(mark, undecided)) nextMarks.push(undecided);
    }
    await db.own.bulkPut(nextOwn);
    await db.pendingMarks.bulkPut(nextMarks);
  });
  announceLocalChange();
}

/** Only what nothing had been decided about here. */
export async function addDecisions({ marks, own }: Decisions) {
  await db.transaction('rw', [db.pendingMarks, db.own], async () => {
    const rev = Date.now();
    const knownMarks = new Set((await db.pendingMarks.toCollection().primaryKeys()) as string[]);
    const knownOwn = new Set((await db.own.toCollection().primaryKeys()) as string[]);
    await db.own.bulkPut(own.filter(({ id }) => !knownOwn.has(id)).map((series) => ({ ...series, rev })));
    await db.pendingMarks.bulkPut(marks.filter(({ id }) => !knownMarks.has(id)).map((mark) => ({ ...mark, rev })));
  });
  announceLocalChange();
}

export async function restoreSnapshot(fileName: string) {
  const snapshot = await db.backups.get(fileName);
  if (!snapshot) throw new Error('missing');
  const { mangas, decisions } = parseSnapshot(snapshot.data);
  await takeSnapshot('restore');
  // All or nothing: a half restored collection would travel to the other devices.
  await db.transaction('rw', [db.mangas, db.tombstones, db.pendingMarks, db.own, db.pending, db.reading], async () => {
    await replaceCollection(mangas);
    if (decisions) await restoreDecisions(decisions);
  });
}
