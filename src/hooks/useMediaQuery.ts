import { useSyncExternalStore } from 'react';

export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    },
    () => window.matchMedia(query).matches
  );

/** Room for the side rails. */
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
export const useIsPhone = () => useMediaQuery('(max-width: 639px)');
