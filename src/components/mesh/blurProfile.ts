/**
 * Gaussian-blurred disc → radial-gradient.
 *
 * CSS `filter: blur(σ)` on a large solid circle is one of the most expensive
 * things a browser can composite, and the old mesh animated 45 of them.
 * Visually, a blurred disc is just a radially symmetric falloff, so we compute
 * that falloff exactly and paint it with a plain radial-gradient instead:
 * same look, no filter, compositor-only animation.
 *
 * Intensity of a uniform disc of radius R blurred by a Gaussian of std-dev σ,
 * at distance r from its centre:
 *   I(r) = ∫₀ᴿ (ρ/σ²) · e^{-(r²+ρ²)/(2σ²)} · I₀(rρ/σ²) dρ
 * evaluated with the exponentially-scaled Bessel I₀ to stay finite.
 */

/** Exponentially scaled modified Bessel function e^{-x}·I₀(x) (Abramowitz & Stegun 9.8.1–9.8.2). */
function besselI0e(x: number): number {
  const ax = Math.abs(x);
  if (ax <= 3.75) {
    const t = (ax / 3.75) ** 2;
    const i0 =
      1 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 + t * (0.2659732 + t * (0.0360768 + t * 0.0045813)))));
    return i0 * Math.exp(-ax);
  }
  const t = 3.75 / ax;
  return (
    (0.39894228 +
      t *
        (0.01328592 +
          t *
            (0.00225319 +
              t *
                (-0.00157565 +
                  t * (0.00916281 + t * (-0.02057706 + t * (0.02635537 + t * (-0.01647633 + t * 0.00392377)))))))) /
    Math.sqrt(ax)
  );
}

function discIntensity(r: number, R: number, s: number): number {
  const n = 96; // Simpson panels (even)
  const h = R / n;
  const s2 = s * s;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const rho = i * h;
    const f = (rho / s2) * Math.exp(-((r - rho) ** 2) / (2 * s2)) * besselI0e((r * rho) / s2);
    sum += f * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2);
  }
  return Math.min(1, Math.max(0, (sum * h) / 3));
}

/** How far past the disc edge the glow is painted (in σ). Beyond 3σ the alpha is < 0.2%. */
export const GLOW_REACH_SIGMAS = 3;

const cache = new Map<string, string>();

/**
 * Returns the `radial-gradient(...)` for a disc of radius R blurred by σ, in the
 * given colour. The gradient is meant for a box whose half-size is R + 3σ.
 */
export function blurredDiscGradient(hex: string, R: number, sigma: number): string {
  const Rr = Math.round(R);
  const key = `${hex}|${Rr}|${sigma}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const h = hex.replace('#', '');
  const rgb = `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
  const outer = Rr + GLOW_REACH_SIGMAS * sigma;

  // Sample densely around the soft edge, sparsely in the flat core.
  const pts = new Set<number>([0]);
  const core = Math.max(0, Rr - 3 * sigma);
  for (let i = 1; i <= 3; i++) pts.add((core * i) / 3);
  for (let k = -3; k <= GLOW_REACH_SIGMAS; k += 0.5) pts.add(Math.max(0, Rr + k * sigma));
  pts.add(outer);

  const stops = [...pts]
    .sort((a, b) => a - b)
    .map((r) => {
      const a = r >= outer ? 0 : discIntensity(r, Rr, sigma);
      return `rgba(${rgb}, ${a.toFixed(3)}) ${r.toFixed(1)}px`;
    });

  const css = `radial-gradient(circle closest-side, ${stops.join(', ')})`;
  if (cache.size > 200) cache.clear();
  cache.set(key, css);
  return css;
}
