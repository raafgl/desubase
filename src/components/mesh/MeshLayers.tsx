import React, { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MainView } from '../../types';
import { DUR } from '../../lib/motion';
import { useMode } from '../../lib/theme';
import { blurredDiscGradient, GLOW_REACH_SIGMAS } from './blurProfile';
import { MESH_PALETTES, MESH_VIEWS, MeshVariant, NOISE_SIZES, ORB_LAYOUTS, OrbSpec } from './meshTheme';
import noiseUrl from '../../assets/images/noise.webp';
import textureUrl from '../../assets/images/mesh-texture.webp';

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const SM_QUERY = '(min-width: 640px)';

/** One shared listener for the `sm` breakpoint instead of one per orb. */
function useIsSm(): boolean {
  const [isSm, setIsSm] = useState(() => typeof window !== 'undefined' && window.matchMedia(SM_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(SM_QUERY);
    const on = () => setIsSm(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return isSm;
}

/**
 * Keeps a set of "alive" keys: the active one plus any that were active within
 * the last `holdMs`, so cross-fades can finish before their content unmounts.
 */
function useAliveSet<T>(active: T | null, holdMs: number): Set<T> {
  const [alive, setAlive] = useState<Set<T>>(() => new Set(active === null ? [] : [active]));
  useEffect(() => {
    if (active !== null) setAlive((prev) => (prev.has(active) ? prev : new Set([...prev, active])));
    const timer = setTimeout(
      () =>
        setAlive((prev) =>
          prev.size === (active === null ? 0 : 1) && (active === null || prev.has(active))
            ? prev
            : new Set(active === null ? [] : [active])
        ),
      holdMs
    );
    return () => clearTimeout(timer);
  }, [active, holdMs]);
  return alive;
}

/* ------------------------------------------------------------------ */
/* Orb                                                                 */
/* ------------------------------------------------------------------ */

const GlowOrb: React.FC<{ spec: OrbSpec; color: string; isSm: boolean }> = memo(({ spec, color, isSm }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [radius, setRadius] = useState(0);
  const sigma = spec.blur[isSm ? 1 : 0];

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Layout size is unaffected by the drift animation (transform only), so this only fires on resize.
    const ro = new ResizeObserver(([entry]) => setRadius(Math.round(entry.contentRect.width / 2)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const reach = GLOW_REACH_SIGMAS * sigma;
  return (
    <div ref={ref} className={`mesh-orb ${spec.className}`} aria-hidden="true">
      {radius > 0 && (
        <div
          className="absolute rounded-full"
          style={{ inset: -reach, backgroundImage: blurredDiscGradient(color, radius, sigma) }}
        />
      )}
    </div>
  );
});
GlowOrb.displayName = 'GlowOrb';

/* ------------------------------------------------------------------ */
/* One palette layer (base gradient + texture + 5 orbs)                */
/* ------------------------------------------------------------------ */

const PaletteLayer: React.FC<{ view: MainView; variant: MeshVariant; isSm: boolean }> = memo(
  ({ view, variant, isSm }) => {
    const mode = useMode();
    const palette = MESH_PALETTES[view];
    const orbs = ORB_LAYOUTS[variant];
    return (
      <>
        <div
          className={`absolute inset-0 bg-gradient-to-br ${
            variant === 'page' ? palette.pageGradient : palette.modalGradient
          }`}
        />
        {palette.textured && (
          <div
            className={`absolute inset-0 mix-blend-soft-light bg-cover bg-center ${variant === 'page' ? 'opacity-20' : 'opacity-15'}`}
            style={{ backgroundImage: `url(${textureUrl})` }}
          />
        )}
        {orbs.map((spec, i) => (
          <GlowOrb key={i} spec={spec} color={palette.orbs[mode][i]} isSm={isSm} />
        ))}
      </>
    );
  }
);
PaletteLayer.displayName = 'PaletteLayer';

export const NoiseOverlay: React.FC<{ variant: MeshVariant }> = ({ variant }) => {
  const [big, small] = NOISE_SIZES[variant];
  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.22]"
        style={{ backgroundImage: `url(${noiseUrl})`, backgroundSize: `${big}px ${big}px` }}
      />
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-[0.12]"
        style={{ backgroundImage: `url(${noiseUrl})`, backgroundSize: `${small}px ${small}px` }}
      />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Full-viewport mesh (page background and rail slices)                */
/* ------------------------------------------------------------------ */

/** Section colours cross-fade at the same pace everywhere, so the page changes in unison. */
const FADE_MS = DUR.scene * 1000;

interface ViewportMeshProps {
  view: MainView;
  withNoise?: boolean;
}

/**
 * Only the active palette (plus the one fading out) renders orbs. The incoming
 * layer fades in on top while the outgoing one stays opaque underneath.
 */
export const ViewportMesh: React.FC<ViewportMeshProps> = memo(({ view, withNoise = true }) => {
  const isSm = useIsSm();
  const alive = useAliveSet<MainView>(view, FADE_MS);
  return (
    <div className="ds-mesh">
      {MESH_VIEWS.map((v) => (
        <div
          key={v}
          className={`ds-mesh__l ${MESH_PALETTES[v].pageBg}`}
          style={
            v === view
              ? { opacity: 1, zIndex: 0, transition: `opacity ${FADE_MS}ms cubic-bezier(.645,.045,.355,1)` }
              : { opacity: 0, zIndex: -1, transition: `opacity 0s linear ${FADE_MS}ms` }
          }
        >
          {alive.has(v) && <PaletteLayer view={v} variant="page" isSm={isSm} />}
        </div>
      ))}
      {withNoise && <NoiseOverlay variant="page" />}
    </div>
  );
});
ViewportMesh.displayName = 'ViewportMesh';

/** Mesh for modal panels: one palette, smaller orbs, mounted only while the modal is. */
export const ModalMesh: React.FC<{ view: MainView }> = memo(({ view }) => {
  const isSm = useIsSm();
  return (
    <>
      <PaletteLayer view={view} variant="modal" isSm={isSm} />
      <NoiseOverlay variant="modal" />
      <div className="absolute inset-0 pointer-events-none bg-[var(--deep)]/25" />
    </>
  );
});
ModalMesh.displayName = 'ModalMesh';

/** Slice of the viewport mesh painted behind a rail, so the rail matches the page exactly. */
export const RailMesh: React.FC<{ view: MainView; side: 'left' | 'right' }> = memo(({ view, side }) => (
  <div
    className={`absolute top-0 ${side === 'left' ? 'left-0' : 'right-0'} w-screen h-screen pointer-events-none overflow-hidden select-none ${MESH_PALETTES[view].pageBg}`}
    aria-hidden="true"
  >
    <ViewportMesh view={view} />
  </div>
));
RailMesh.displayName = 'RailMesh';
