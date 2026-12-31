import { useSyncExternalStore } from 'react';
import type { PendingSeries } from '../types';
import { storeUploadedCover } from './covers';
import { LookupError, type LookupProblem, type ReadingNote } from './remote/types';
import { lookUpLink } from './sync';

/** The link being looked up in "Add". It goes on while someone visits another section. */
export type LookupState =
  | { status: 'idle' }
  /** Shared from another app, and not looked up yet. */
  | { status: 'waiting'; url: string }
  | { status: 'busy'; url: string }
  | { status: 'failed'; url: string; problem: LookupProblem }
  | { status: 'found'; url: string; series: Omit<PendingSeries, 'id'>; reading?: ReadingNote; coverImage: string };

let state: LookupState = { status: 'idle' };
const listeners = new Set<() => void>();
const update = (next: LookupState) => {
  state = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useLookup = () => useSyncExternalStore(subscribe, () => state);
/** Leaves a link in its field. */
export const offerLink = (url: string) => update({ status: 'waiting', url });
/** Also stops waiting for an answer. */
export const forgetLookup = () => update({ status: 'idle' });

export async function startLookup(link: string) {
  const url = link.trim();
  const request: LookupState = { status: 'busy', url };
  update(request);
  try {
    const { series, reading, cover } = await lookUpLink(url);
    // Without its cover it is still worth having.
    const coverImage = cover ? await storeUploadedCover(cover).catch(() => '') : '';
    if (state === request) update({ status: 'found', url, series, reading, coverImage });
  } catch (error) {
    if (!(error instanceof LookupError)) console.error('[desubase] The link was not looked up', error);
    const problem = error instanceof LookupError ? error.problem : 'failed';
    if (state === request) update({ status: 'failed', url, problem });
  }
}

/** Looks up the link that was left waiting, once there is where to ask. */
export function startOfferedLink() {
  if (state.status === 'waiting') void startLookup(state.url);
}
