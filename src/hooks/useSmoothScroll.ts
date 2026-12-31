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
        // The page keeps the room of what stays at the top: see scroll-padding in the styles.
        if (lenis.current) {
          lenis.current.resize();
          lenis.current.scrollTo(target, { force: true, immediate: !smooth, duration: 1.2 });
          return;
        }
        if (typeof target === 'number') window.scrollTo(0, target);
        else target.scrollIntoView();
      },
    }),
    []
  );
}
