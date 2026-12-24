import { useSyncExternalStore } from 'react';
import type { Notice, NoticeType } from '../types';

let current: Notice | null = null;
let timer = 0;
let count = 0;
const listeners = new Set<() => void>();

function show(notice: Notice | null) {
  current = notice;
  listeners.forEach((listener) => listener());
}

/** Shows a short notice. Errors stay longer, since they usually need reading twice. */
export function notify(message: string, type: NoticeType = 'success') {
  clearTimeout(timer);
  timer = window.setTimeout(() => show(null), type === 'error' ? 8000 : 3500);
  show({ id: ++count, message, type });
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
