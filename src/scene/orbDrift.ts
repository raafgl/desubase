/** Placement and drift of the five orbs, mirroring the CSS fallback (`mesh-orb-*` keyframes). */
interface Keyframe {
  t: number;
  x: number;
  y: number;
  s: number;
  o?: number;
}

interface OrbTrack {
  vw: number;
  max: number;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  blur: [number, number];
  baseOpacity: number;
  period: number;
  keys: Keyframe[];
}

const TRACKS: OrbTrack[] = [
  {
    vw: 0.68,
    max: 950,
    top: -0.12,
    right: -0.1,
    blur: [90, 120],
    baseOpacity: 1,
    period: 13,
    keys: [
      { t: 0, x: 0, y: 0, s: 1, o: 0.92 },
      { t: 0.33, x: -0.16, y: 0.12, s: 1.16, o: 0.98 },
      { t: 0.66, x: 0.1, y: -0.08, s: 0.92, o: 0.88 },
      { t: 1, x: -0.08, y: 0.09, s: 1.08, o: 0.95 },
    ],
  },
  {
    vw: 0.7,
    max: 980,
    top: -0.18,
    left: -0.14,
    blur: [95, 130],
    baseOpacity: 1,
    period: 15,
    keys: [
      { t: 0, x: 0, y: 0, s: 1, o: 0.95 },
      { t: 0.4, x: 0.14, y: -0.1, s: 1.2, o: 0.88 },
      { t: 0.75, x: -0.1, y: 0.15, s: 0.92, o: 0.98 },
      { t: 1, x: 0.08, y: 0.06, s: 1.1, o: 0.92 },
    ],
  },
  {
    vw: 0.65,
    max: 920,
    bottom: -0.16,
    left: -0.12,
    blur: [90, 120],
    baseOpacity: 1,
    period: 12,
    keys: [
      { t: 0, x: 0, y: 0, s: 1, o: 0.9 },
      { t: 0.35, x: -0.12, y: -0.15, s: 1.22, o: 0.96 },
      { t: 0.7, x: 0.14, y: 0.09, s: 0.89, o: 0.86 },
      { t: 1, x: -0.06, y: 0.08, s: 1.12, o: 0.92 },
    ],
  },
  {
    vw: 0.75,
    max: 1000,
    bottom: -0.14,
    right: -0.1,
    blur: [100, 140],
    baseOpacity: 1,
    period: 16,
    keys: [
      { t: 0, x: 0, y: 0, s: 1, o: 0.95 },
      { t: 0.5, x: 0.12, y: 0.12, s: 1.18, o: 0.88 },
      { t: 1, x: -0.1, y: -0.08, s: 0.9, o: 0.98 },
    ],
  },
  {
    vw: 0.45,
    max: 650,
    top: 0.3,
    left: 0.3,
    blur: [90, 115],
    baseOpacity: 0.7,
    period: 11,
    keys: [
      { t: 0, x: 0, y: 0, s: 1 },
      { t: 0.5, x: -0.16, y: 0.16, s: 1.3 },
      { t: 1, x: 0.12, y: -0.12, s: 0.85 },
    ],
  },
];

/** CSS cubic-bezier(x1, y1, x2, y2) evaluated at `x`. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const curve = (a: number, b: number, t: number) =>
    3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  return (x: number) => {
    let low = 0;
    let high = 1;
    let t = x;
    for (let i = 0; i < 22; i++) {
      t = (low + high) / 2;
      if (curve(x1, x2, t) < x) low = t;
      else high = t;
    }
    return curve(y1, y2, t);
  };
}

const easeInOut = cubicBezier(0.42, 0, 0.58, 1);

function sample(keys: Keyframe[], progress: number) {
  let i = 0;
  while (i < keys.length - 2 && progress > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const k = easeInOut(Math.min(1, Math.max(0, (progress - a.t) / (b.t - a.t))));
  const mix = (from = 1, to = 1) => from + (to - from) * k;
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), s: mix(a.s, b.s), o: mix(a.o, b.o) };
}

/** Orb centres, radii and blur in CSS px (y down) at `time` seconds. */
export function orbsAt(time: number, width: number, height: number, still: boolean) {
  return TRACKS.map((track) => {
    const size = Math.min(track.vw * width, track.max);
    const left = track.left !== undefined ? track.left * width : width * (1 - (track.right ?? 0)) - size;
    const top = track.top !== undefined ? track.top * height : height * (1 - (track.bottom ?? 0)) - size;
    let progress = still ? 0 : (time / track.period) % 2;
    if (progress > 1) progress = 2 - progress;
    const k = sample(track.keys, progress);
    return {
      cx: left + size / 2 + k.x * size,
      cy: top + size / 2 + k.y * size,
      r: (size / 2) * k.s,
      sigma: track.blur[width >= 640 ? 1 : 0] * k.s,
      opacity: k.o * track.baseOpacity,
    };
  });
}
