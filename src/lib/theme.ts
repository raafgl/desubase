import { useSyncExternalStore } from 'react';

/**
 * Light, dark or automatic. The active mode lives in <html data-mode>; the
 * choice is kept in localStorage. public/theme-init.js applies it before the
 * first paint, so the page never flashes the wrong mode.
 */
export type ThemeChoice = 'light' | 'dark' | 'auto';
export type Mode = 'light' | 'dark';

const KEY = 'desubase-theme';
export const THEME_EVENT = 'desubase:theme';

const root = document.documentElement;
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function getChoice(): ThemeChoice {
  try {
    return (localStorage.getItem(KEY) as ThemeChoice) || 'auto';
  } catch {
    return 'auto';
  }
}

/** When the app is embedded, the host page can state its theme in data-theme. */
function prefersDark(): boolean {
  const host = root.getAttribute('data-theme');
  return host === 'dark' || host === 'light' ? host === 'dark' : systemDark.matches;
}

export const getMode = (): Mode => (root.dataset.mode === 'dark' ? 'dark' : 'light');

function apply() {
  const choice = getChoice();
  root.dataset.mode = choice === 'dark' || (choice === 'auto' && prefersDark()) ? 'dark' : 'light';
  window.dispatchEvent(new Event(THEME_EVENT));
  notify();
}

/** Switches the mode everywhere at once, revealed as a circle that opens from `origin`. */
export function setTheme(choice: ThemeChoice, origin?: Element | null) {
  const commit = () => {
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      /* private browsing: the choice lasts for this visit */
    }
    apply();
  };
  const before = getMode();
  root.classList.add('theme-switching');

  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    commit();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    return;
  }

  const box = origin?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : innerWidth / 2;
  const y = box ? box.top + box.height / 2 : innerHeight / 2;
  root.style.setProperty('--vt-x', `${x}px`);
  root.style.setProperty('--vt-y', `${y}px`);
  root.style.setProperty('--vt-r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);

  const transition = document.startViewTransition(async () => {
    commit();
    // Gives the 3D scene one frame to draw the new palette before the snapshot.
    if (getMode() !== before) await new Promise((done) => setTimeout(done, 40));
  });
  transition.finished.finally(() => root.classList.remove('theme-switching'));
}

apply();
const followSystem = () => {
  if (getChoice() === 'auto') apply();
};
systemDark.addEventListener('change', followSystem);
new MutationObserver(followSystem).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

export const useThemeChoice = () => useSyncExternalStore(subscribe, getChoice);
export const useMode = () => useSyncExternalStore(subscribe, getMode);
