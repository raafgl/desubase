import { type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { MainView } from '../types';

/** While <html> has `ds-tint`, every section colour moves on the same clock. */
const TINT_MS = 1100;

interface Scroller {
  to: (target: number, options?: { smooth?: boolean }) => void;
}

/** The section on screen. Each one keeps its scroll position for when it is opened again. */
export function useSection(scroller: RefObject<Scroller>) {
  const [view, setView] = useState<MainView>('database');
  const current = useRef(view);
  const positions = useRef<Record<MainView, number>>({ add: 0, database: 0, search: 0 });
  const changed = useRef(false);
  const timer = useRef(0);

  useLayoutEffect(() => {
    document.documentElement.dataset.view = view;
  }, [view]);

  /** `fromTop` forgets where the section was. */
  const go = useCallback(
    (next: MainView, { fromTop = false } = {}) => {
      if (next === current.current) {
        scroller.current.to(0);
        return;
      }
      positions.current[current.current] = window.scrollY;
      if (fromTop) positions.current[next] = 0;
      current.current = next;
      changed.current = true;
      const { classList } = document.documentElement;
      classList.add('ds-tint');
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => classList.remove('ds-tint'), TINT_MS);
      setView(next);
    },
    [scroller]
  );

  /** Call it when the previous section has left the screen. */
  const settle = useCallback(() => {
    const position = changed.current ? positions.current[current.current] : 0;
    changed.current = false;
    scroller.current.to(0, { smooth: false });
    // The new section needs a frame to have its height.
    if (position) requestAnimationFrame(() => scroller.current.to(position, { smooth: false }));
  }, [scroller]);

  return { view, go, settle };
}
