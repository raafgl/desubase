import { useSyncExternalStore } from 'react';
import { moveInlineCovers, pruneCovers } from './covers';
import { hasDraft, loadDraft } from './draft';
import { libraryPending, loadLibrary, markLibraryDone } from './library';
import { startOfferedLink } from './lookup';
import { takeDailySnapshot } from './snapshots';
import { canLookUp, startSync } from './sync';

export interface BootState {
  /** Until it is done, an empty collection may only mean that it has not arrived yet. */
  done: boolean;
  progress?: { done: number; total: number };
  failed: boolean;
}

let state: BootState = { done: false, failed: false };
const listeners = new Set<() => void>();
function update(next: Partial<BootState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}
export const useBoot = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => state
  );

/** On a new device the store has the collection already; the starting library is for when it does not answer. */
const FIRST_SYNC_MS = 8_000;

const attempt = async (name: string, task: () => Promise<unknown>) => {
  try {
    await task();
    return true;
  } catch (error) {
    console.error(`[desubase] ${name} failed`, error);
    return false;
  }
};

export async function boot() {
  await attempt('Moving covers', moveInlineCovers);
  const synced = startSync();
  // With another series in the form, whoever shared it decides when to replace it.
  if (canLookUp() && !hasDraft()) startOfferedLink();
  if (libraryPending()) {
    const count = await Promise.race([synced, new Promise<number>((done) => setTimeout(done, FIRST_SYNC_MS, 0))]);
    if (count) markLibraryDone();
    else {
      const loaded = await attempt('Loading the library', () =>
        loadLibrary((done, total) => update({ progress: { done, total } }))
      );
      if (!loaded) update({ failed: true });
    }
  }
  update({ done: true, progress: undefined });
  await attempt('The daily backup', takeDailySnapshot);
  await attempt('Clearing covers', pruneCovers);
}

/** What the first paint needs. */
export const prepare = () => attempt('Reading the draft', loadDraft);
