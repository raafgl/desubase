import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * Rails and modals are layers over the page. Escape and the browser's Back
 * button always close the topmost one, and the page behind stays still while
 * any is open.
 */
interface Layer {
  close: () => void;
}

const stack: Layer[] = [];
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const top = () => stack[stack.length - 1];
/** The extra history entry that Back consumes while a layer is open. */
const hasEntry = () => window.history.state?.ds === 1;
const addEntry = () => window.history.pushState({ ds: 1 }, '');

window.addEventListener('keydown', (event) => {
  // A suggestion list or a similar control may have used this Escape already.
  if (event.key === 'Escape' && !event.defaultPrevented && top()) {
    event.preventDefault();
    top().close();
  }
});

window.addEventListener('popstate', () => {
  if (!top() || hasEntry()) return;
  top().close();
  // Another layer may remain, or this one may have asked before closing.
  setTimeout(() => top() && !hasEntry() && addEntry(), 80);
});

function enter(layer: Layer) {
  stack.push(layer);
  if (!hasEntry()) addEntry();
  notify();
}

let goingBack = 0;
function leave(layer: Layer) {
  stack.splice(stack.indexOf(layer), 1);
  notify();
  // One layer often opens right after another closes: only go back if none did. And only once
  // when several close together, because a second step back would leave the app.
  clearTimeout(goingBack);
  goingBack = window.setTimeout(() => !stack.length && hasEntry() && window.history.back(), 250);
}

/** Registers a layer while `open`. `onClose` may decide to stay open. */
export function useLayer(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const layer: Layer = { close: () => close.current() };
    enter(layer);
    return () => leave(layer);
  }, [open]);
}

export const useAnyLayerOpen = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => stack.length > 0
  );

// After a reload with a layer open, the entry is still there but the layer is not.
if (hasEntry()) window.history.replaceState(null, '');
