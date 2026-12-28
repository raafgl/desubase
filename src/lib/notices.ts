import { useSyncExternalStore } from 'react';
import type { Notice, NoticeAction, NoticeType } from '../types';

let current: Notice | null = null;
let timer = 0;
let count = 0;
const listeners = new Set<() => void>();

function show(notice: Notice | null) {
  current = notice;
  listeners.forEach((listener) => listener());
}

/** Shows a short notice. Errors and those with something to do stay longer, since they need reading twice. */
export function notify(message: string, type: NoticeType = 'success', action?: NoticeAction) {
  clearTimeout(timer);
  if (!action?.stays) timer = window.setTimeout(() => show(null), type === 'error' || action ? 8000 : 3500);
  show({ id: ++count, message, type, action });
}

export function dismissNotice() {
  clearTimeout(timer);
  show(null);
}

export const useNotice = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => current
  );
