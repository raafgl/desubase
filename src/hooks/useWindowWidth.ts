import { useSyncExternalStore } from 'react';

export const useWindowWidth = () =>
  useSyncExternalStore(
    (listener) => {
      window.addEventListener('resize', listener);
      return () => window.removeEventListener('resize', listener);
    },
    () => window.innerWidth
  );
