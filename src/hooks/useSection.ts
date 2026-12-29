import { type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { MainView } from '../types';

/** While <html> has `ds-tint`, every section colour moves on the same clock. */
const TINT_MS = 1100;

interface Scroller {
  to: (target: number, options?: { smooth?: boolean }) => void;
}

/** The section on screen. Each one keeps its scroll position for when it is opened again. `start` is where a reload left off. */
export function useSection(scroller: RefObject<Scroller>, start: { view: MainView; scroll: number }) {
  const [view, setView] = useState(start.view);
  const current = useRef(view);
  const positions = useRef<Record<MainView, number>>({ add: 0, database: 0, search: 0, [start.view]: start.scroll });
  const changed = useRef(start.scroll > 0);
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

  /** Call it when the previous section, or the notice of the first load, has left the screen. */
  const settle = useCallback(() => {
    const position = changed.current ? positions.current[current.current] : 0;
    changed.current = false;
    scroller.current.to(0, { smooth: false });
    if (!position) return;
    const section = current.current;
    // The new section needs some frames to have its height, more of them when the whole app is starting.
    const reach = (framesLeft: number) => {
      if (section !== current.current) return;
      const isTall = document.documentElement.scrollHeight - window.innerHeight >= position;
      if (isTall || !framesLeft) scroller.current.to(position, { smooth: false });
      else requestAnimationFrame(() => reach(framesLeft - 1));
    };
    requestAnimationFrame(() => reach(60));
  }, [scroller]);

  return { view, go, settle };
}
