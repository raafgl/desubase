/** Full-screen gradient field: the section gradient, five blurred orbs and an optional texture. */
export const FIELD_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const FIELD_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;           // CSS px
uniform vec3 uBg;
uniform vec4 uGrad[3];
uniform vec3 uOrbColor[5];
uniform vec4 uOrb[5];        // cx, cy, r, sigma (CSS px, y down)
uniform float uOrbAlpha[5];
uniform sampler2D uTex;
uniform float uTexAmount;    // soft-light texture strength (Add palette)

// erf approximation (Abramowitz & Stegun 7.1.26)
float erf_(float x) {
  float s = sign(x); x = abs(x);
  float t = 1.0 / (1.0 + 0.3275911 * x);
  float y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-x * x);
  return s * y;
}
// Gaussian-blurred disc of radius R, std-dev s, at distance d.
float disc(float d, float R, float s) {
  float edge = 0.5 - 0.5 * erf_((d - R) / (s * 1.41421356));
  float core = 1.0 - exp(-(R * R) / (2.0 * s * s));
  return clamp(edge * core, 0.0, 1.0);
}
vec3 over(vec3 dst, vec3 src, float a) { return mix(dst, src, a); }
float softLight(float b, float s) {
  return s <= 0.5 ? b - (1.0 - 2.0 * s) * b * (1.0 - b)
                  : b + (2.0 * s - 1.0) * ((b <= 0.25 ? ((16.0 * b - 12.0) * b + 4.0) * b : sqrt(b)) - b);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes; // CSS px, y down
  vec3 c = uBg;

  // linear-gradient(135deg, a, b 50%, c): CSS gradient-line maths
  vec2 dir = vec2(0.70710678, 0.70710678);
  float len = abs(uRes.x * dir.x) + abs(uRes.y * dir.y);
  float g = clamp(dot(p - uRes * 0.5, dir) / len + 0.5, 0.0, 1.0);
  vec4 a = uGrad[0], b = uGrad[1], d = uGrad[2];
  vec4 ga = g < 0.5 ? mix(vec4(a.rgb * a.a, a.a), vec4(b.rgb * b.a, b.a), g * 2.0)
                    : mix(vec4(b.rgb * b.a, b.a), vec4(d.rgb * d.a, d.a), (g - 0.5) * 2.0);
  c = c * (1.0 - ga.a) + ga.rgb;

  if (uTexAmount > 0.0) {
    vec3 t = texture2D(uTex, vUv).rgb;
    vec3 sl = vec3(softLight(c.r, t.r), softLight(c.g, t.g), softLight(c.b, t.b));
    c = mix(c, sl, uTexAmount);
  }

  for (int i = 0; i < 5; i++) {
    vec4 o = uOrb[i];
    float k = disc(distance(p, o.xy), o.z, o.w) * uOrbAlpha[i];
    c = over(c, uOrbColor[i], k);
  }

  // sRGB → linear, so the glass refracts physically correct values;
  // colorspace_fragment converts back for the screen (exact round trip).
  vec3 lin = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  gl_FragColor = vec4(lin, 1.0);
  #include <colorspace_fragment>
}`;

/** Studio that lights the logo: grey sweep, white floor and softbox panels. */
export const STUDIO_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const STUDIO_FRAGMENT = /* glsl */ `
varying vec3 vDir;
float band(float x, float a, float b, float soft) {
  return smoothstep(a - soft, a + soft, x) * (1.0 - smoothstep(b - soft, b + soft, x));
}
void main() {
  vec3 d = normalize(vDir);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, d.z);
  // grey sweep: what the front faces see, a little lighter towards the floor
  float c = mix(0.58, 0.40, smoothstep(0.1, 1.2, el)) + 0.06 * sin(az * 1.3);
  // white floor: undersides read bright
  c = mix(c, 2.1, smoothstep(-0.12, -0.42, el));
  // dark seam where floor meets sweep: thin dark lines along rounded edges
  c *= 1.0 - 0.82 * exp(-pow((el + 0.16) / 0.045, 2.0));
  // two tall softbox panels behind-right with a gap between them: the side
  // walls read bright with a darker band, brightest low, falling off upwards
  float panels = max(band(az, 1.72, 2.28, 0.06), band(az, 2.46, 3.06, 0.06)) * band(el, -0.05, 0.9, 0.06);
  c = mix(c, 3.3 * (1.0 - 0.45 * smoothstep(0.15, 0.9, el)), panels);
  // a second, thinner strip behind-left for a moving glint on the D
  c = mix(c, 2.4, band(az, -2.75, -2.45, 0.05) * band(el, -0.05, 0.75, 0.05));
  // a dim card overhead so the top bevels catch a line
  c = mix(c, 1.4, band(el, 1.05, 1.35, 0.06) * band(az, -1.2, 1.2, 0.2));
  gl_FragColor = vec4(vec3(c), 1.0);
}`;

/** Tints the chrome reflections with the section ramp, then adds a little haze. */
export const CHROME_HEADER = /* glsl */ `uniform vec3 uHaze;
uniform float uHazeAmount;
uniform vec3 uRamp[4];
uniform float uDark;
void main() {`;

export const CHROME_TONEMAP = /* glsl */ `vec3 chromeIn = gl_FragColor.rgb;
float lum = dot(chromeIn, vec3(0.2126, 0.7152, 0.0722));
vec3 anod = mix(uRamp[0], uRamp[1], smoothstep(0.04, 0.34, lum));
anod = mix(anod, uRamp[2], smoothstep(0.3, 1.4, lum));
anod = mix(anod, uRamp[3], smoothstep(1.4, 2.8, lum));
anod *= mix(max(1.0, lum / 3.0), 1.0, uDark);
gl_FragColor.rgb = mix(chromeIn, anod, mix(0.9, 0.97, uDark));
gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, uHazeAmount);
#include <tonemapping_fragment>`;
