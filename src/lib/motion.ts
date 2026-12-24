/**
 * Motion system: two speeds and one page curve.
 *  - `fast`: hovers, focus and whatever leaves the screen.
 *  - `scene`: rails, folds, modals, notices and section colours.
 */
export const reducedMotion =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Bezier = [number, number, number, number];

export const EASE: Record<'page' | 'reveal' | 'fade', Bezier> = {
  page: [0.645, 0.045, 0.355, 1],
  reveal: [0.22, 1, 0.36, 1],
  fade: [0.215, 0.61, 0.355, 1],
};

export const DUR = reducedMotion ? { fast: 0.15, scene: 0.2 } : { fast: 0.25, scene: 0.9 };

/** Height + opacity gesture shared by the filter accordions and the folded groups. */
export const foldTransition = { duration: DUR.scene, ease: EASE.page };

export const viewMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.7, ease: EASE.fade } },
  exit: { opacity: 0, transition: { duration: 0.25, ease: EASE.page } },
};

export const backdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.45, ease: EASE.fade } },
  exit: { opacity: 0, transition: { duration: DUR.scene, ease: EASE.page } },
};

export const panelMotion = {
  initial: { opacity: 0, y: reducedMotion ? 0 : 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      y: { duration: DUR.scene, ease: EASE.reveal },
      opacity: { duration: DUR.scene, ease: EASE.fade },
    },
  },
  exit: {
    opacity: 0,
    y: reducedMotion ? 0 : 12,
    transition: {
      y: { duration: DUR.scene, ease: EASE.page },
      opacity: { duration: DUR.scene * 0.8, ease: EASE.page },
    },
  },
};
