import type { Manga, OwnSeries, PendingSeries } from '../../types';
import type { PendingMark } from '../db';

/** What each sync store keeps for one series. */
export interface RemoteDoc {
  id: string;
  rev: number;
  /** Absent once the series has been deleted. */
  manga?: Omit<Manga, 'rev'>;
  /** Where the store keeps the cover file, when it has it. */
  coverKey?: string;
}

/** The lists that only come down: the series still to read and the ones being read. */
export type ListName = 'pending' | 'reading';

/** The part of a store that keeps the series still to read and the ones being read. */
export interface PendingStore {
  /** `lists` only has the ones that are not in the version already `known`. */
  pull(known: Partial<Record<ListName, string>>): Promise<{
    marks: PendingMark[];
    own: OwnSeries[];
    lists: Partial<Record<ListName, { version: string; items: PendingSeries[] }>>;
  }>;
  push(changes: { marks: PendingMark[]; own: OwnSeries[] }): Promise<void>;
  downloadCover(id: string): Promise<Blob>;
}

/** What a post says of a series that has been read. It goes before what the sites say. */
export interface ReadingNote {
  title: string;
  year: number;
  notes: string;
}
export interface LookupResult {
  series: Omit<PendingSeries, 'id'>;
  reading?: ReadingNote;
  cover?: Blob;
}
/** `missing`: the link leads to no series. `failed`: the sites did not answer. `slow`: nobody has answered yet. */
export type LookupProblem = 'missing' | 'failed' | 'slow';
export class LookupError extends Error {
  constructor(readonly problem: LookupProblem) {
    super(problem);
  }
}

/** Reasons that need the person; anything else is retried later. */
export type SyncProblem = 'auth' | 'missing' | 'public' | 'full';

export class RemoteError extends Error {
  constructor(readonly problem: SyncProblem) {
    super(problem);
  }
}

/** A place that keeps the collection for all devices. Adding another service means writing one of these. */
export interface RemoteStore {
  /** Stable name, also used to remember which covers were uploaded there. */
  name: string;
  pull(): Promise<RemoteDoc[]>;
  push(docs: RemoteDoc[]): Promise<void>;
  /** Uploads files and returns where each one is: hash → key. */
  uploadCovers(files: { hash: string; blob: Blob }[]): Promise<Map<string, string>>;
  downloadCover(hash: string, key: string): Promise<Blob>;
  /** Absent in the places that do not offer the pending series. */
  pending?: PendingStore;
  /** Asks for everything about the series of a link. Throws a LookupError. Absent where nobody can answer. */
  lookUp?(url: string): Promise<LookupResult>;
  /** Calls back when another device may have changed something. */
  subscribe(onChange: () => void): () => void;
}
