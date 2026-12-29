import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/** Whether a newer version is already on this device, waiting for the page to be opened again. */
let ready = false;
const listeners = new Set<() => void>();
const HOUR = 3_600_000;

function announce() {
  if (ready) return;
  ready = true;
  listeners.forEach((listener) => listener());
}

/** Looks for new versions on opening and, while the app stays open, when coming back to it. */
export function watchForUpdates() {
  // Inside Claude, the viewer already serves the latest version.
  if (window.claude) return;
  // A part that is loaded later is gone once a newer version has been published.
  window.addEventListener('vite:preloadError', announce);
  registerSW({
    onNeedReload: announce,
    onRegisteredSW(_url, registration) {
      let checked = Date.now();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - checked < HOUR) return;
        checked = Date.now();
        registration?.update().catch(() => {});
      });
    },
    onRegisterError: (error) => console.warn('[desubase] New versions cannot be followed', error),
  });
}

export const applyUpdate = () => window.location.reload();

export const useUpdateReady = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => ready
  );
