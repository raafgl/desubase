import type { Manga } from '../../types';

/** What each sync store keeps for one series. */
export interface RemoteDoc {
  id: string;
  rev: number;
  /** Absent once the series has been deleted. */
  manga?: Omit<Manga, 'rev'>;
  /** Where the store keeps the cover file, when it has it. */
  coverKey?: string;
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
  /** Calls back when another device may have changed something. */
  subscribe(onChange: () => void): () => void;
}
