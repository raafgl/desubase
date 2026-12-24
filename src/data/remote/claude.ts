import { RemoteError, type RemoteDoc, type RemoteStore } from './types';

/* The parts of the artifact capabilities used here (see `window.claude.use`). */
interface Snapshot {
  id: string;
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}
interface QuerySnapshot {
  docs: Snapshot[];
  metadata: { fromCache: boolean; hasPendingWrites: boolean };
}
interface Collection {
  get(): Promise<QuerySnapshot>;
  doc(id: string): { set(data: object): Promise<void> };
  onSnapshot(next: (snapshot: QuerySnapshot) => void, error?: (error: unknown) => void): () => void;
}
interface Db {
  collection(path: string): Collection;
}
interface Assets {
  upload(blob: Blob): Promise<{ id: string }>;
}
interface User {
  id(): Promise<string | null>;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Slows down when the platform asks for it, and gives up on what a retry cannot fix. */
async function patiently<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'quota_exceeded' || code === 'quota_or_state') throw new RemoteError('full');
      const temporary = ['resource_exhausted', 'unavailable', 'rate_limited', 'store_unavailable'].includes(code ?? '');
      if (!temporary || attempt === 5) throw error;
      await wait(800 * 2 ** attempt + Math.random() * 400);
    }
  }
}

/** Runs `task` over `items`, a few at a time. */
export async function inParallel<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
  const queue = items[Symbol.iterator]();
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (const item of queue) await task(item);
    })
  );
}

/** Inside Claude: the artifact's own database, in the part that only its viewer can read. */
export async function openClaudeStore(): Promise<RemoteStore | null> {
  if (!window.claude) return null;
  const [db, user, assets] = await Promise.all([
    window.claude.use<Db>('db'),
    window.claude.use<User>('user'),
    window.claude.use<Assets>('assets'),
  ]);
  const viewer = await user?.id();
  if (!db || !viewer) return null;
  const collection = db.collection(`data/users/${viewer}`);

  return {
    name: 'claude',
    async pull() {
      const snapshot = await patiently(() => collection.get());
      // A cached answer may be old or incomplete; merging it could resurrect or hide series.
      if (snapshot.metadata.fromCache) throw new Error('not confirmed yet');
      return snapshot.docs.map((doc) => ({ ...(doc.data() as Omit<RemoteDoc, 'id'>), id: doc.id }));
    },
    async push(docs) {
      await inParallel(docs, 4, ({ id, ...doc }) =>
        // The JSON round trip drops undefined fields, which the store does not accept.
        patiently(() => collection.doc(id).set(JSON.parse(JSON.stringify(doc))))
      );
    },
    async uploadCovers(files) {
      const keys = new Map<string, string>();
      if (!assets) return keys;
      await inParallel(files, 3, async ({ hash, blob }) => {
        keys.set(hash, (await patiently(() => assets.upload(blob))).id);
      });
      return keys;
    },
    async downloadCover(_hash, key) {
      const response = await fetch(`/_blob/${key}`);
      if (!response.ok) throw new Error(`cover ${response.status}`);
      return response.blob();
    },
    subscribe(onChange) {
      return collection.onSnapshot(
        (snapshot) => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) onChange();
        },
        (error) => console.warn('[desubase] Live updates stopped', error)
      );
    },
  };
}
