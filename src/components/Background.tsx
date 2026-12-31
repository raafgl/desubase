import { memo, useEffect, useRef, useState } from 'react';
import { DUR, reducedMotion } from '../lib/motion';
import type { BrandScene } from '../scene/brandScene';
import type { MainView } from '../types';
import { NoiseOverlay, ViewportMesh } from './mesh/MeshLayers';

const FADE_IN_MS = 900;

interface SceneCanvasProps {
  view: MainView;
  paused: boolean;
  onReadyChange: (ready: boolean) => void;
}

/** Loads the 3D scene once the page is idle and fades it in over the CSS mesh. */
const SceneCanvas = ({ view, paused, onReadyChange }: SceneCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BrandScene | null>(null);
  const state = useRef({ view, paused, onReadyChange });
  state.current = { view, paused, onReadyChange };
  const [visible, setVisible] = useState(false);

  const syncActive = () => sceneRef.current?.setActive(document.visibilityState === 'visible' && !state.current.paused);

  useEffect(() => {
    let cancelled = false;
    let readyTimer = 0;
    let cleanup = () => {};

    const start = async () => {
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      try {
        const { createBrandScene } = await import('../scene/brandScene');
        if (cancelled) return;
        const scene = createBrandScene({
          canvas,
          view: state.current.view,
          reducedMotion,
          onFirstFrame: () => {
            if (cancelled) return;
            setVisible(true);
            readyTimer = window.setTimeout(() => state.current.onReadyChange(true), FADE_IN_MS);
          },
          onLost: () => {
            setVisible(false);
            state.current.onReadyChange(false);
          },
        });
        sceneRef.current = scene;
        syncActive();

        const wake = () => scene.wake();
        const handlePointer = (event: PointerEvent) => {
          // A finger is scrolling the page, not pointing at the logo.
          if (event.pointerType === 'touch') return;
          scene.setPointer((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
          wake();
        };
        window.addEventListener('pointermove', handlePointer, { passive: true });
        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('keydown', wake);
        document.addEventListener('visibilitychange', syncActive);
        cleanup = () => {
          window.removeEventListener('pointermove', handlePointer);
          window.removeEventListener('scroll', wake);
          window.removeEventListener('keydown', wake);
          document.removeEventListener('visibilitychange', syncActive);
          scene.dispose();
          sceneRef.current = null;
        };
      } catch {
        // No WebGL: the CSS mesh stays as the background.
      }
    };

    const idle = typeof window.requestIdleCallback === 'function';
    const handle = idle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 500);
    return () => {
      cancelled = true;
      clearTimeout(readyTimer);
      if (idle) window.cancelIdleCallback(handle);
      else clearTimeout(handle);
      cleanup();
      state.current.onReadyChange(false);
    };
  }, []);

  useEffect(() => {
    // Wakes up once the rail or the modal has finished closing.
    const timer = setTimeout(syncActive, paused ? 0 : DUR.scene * 1000);
    return () => clearTimeout(timer);
  }, [paused]);
  useEffect(() => sceneRef.current?.setView(view), [view]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full block"
      style={{ opacity: visible ? 1 : 0, transition: `opacity ${FADE_IN_MS}ms var(--ease-fade)` }}
    />
  );
};

/** `paused` freezes the scene while a rail or a modal covers it. */
export const Background = memo(({ view, paused }: { view: MainView; paused: boolean }) => {
  const [ready, setReady] = useState(false);
  return (
    <div className="ds-backdrop pointer-events-none -z-10 overflow-hidden select-none" aria-hidden="true">
      {!ready && <ViewportMesh view={view} withNoise={false} />}
      <SceneCanvas view={view} paused={paused} onReadyChange={setReady} />
      <NoiseOverlay variant="page" />
    </div>
  );
});
Background.displayName = 'Background';
