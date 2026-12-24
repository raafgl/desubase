import Lenis from 'lenis';
import { useEffect, useMemo, useRef } from 'react';
import { reducedMotion } from '../lib/motion';

const easeOut = (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t));

/** Inertial page scroll, stopped while `locked`. */
export function useSmoothScroll(locked: boolean) {
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const instance = new Lenis({ autoRaf: true, duration: 1.2, easing: easeOut, touchMultiplier: 2 });
    lenis.current = instance;
    return () => {
      instance.destroy();
      lenis.current = null;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = locked ? 'hidden' : '';
    if (locked) lenis.current?.stop();
    else lenis.current?.start();
  }, [locked]);

  return useMemo(
    () => ({
      to(target: number | HTMLElement, { smooth = true } = {}) {
        // Leaves room above a group so its heading does not touch the edge.
        const offset = typeof target === 'number' ? 0 : -110;
        if (lenis.current) {
          lenis.current.resize();
          lenis.current.scrollTo(target, { offset, force: true, immediate: !smooth, duration: 1.2 });
          return;
        }
        const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo(0, top);
      },
    }),
    []
  );
}
