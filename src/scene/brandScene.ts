import {
  BackSide,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  type Shape,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import textureUrl from '../assets/images/mesh-texture.webp';
import { MESH_PALETTES, MESH_VIEWS } from '../components/mesh/meshTheme';
import { LOGO_SVG } from '../components/ui/Brand';
import { DUR } from '../lib/motion';
import { getMode, type Mode, THEME_EVENT } from '../lib/theme';
import type { MainView } from '../types';
import { cubicBezier, orbsAt } from './orbDrift';
import { CHROME_HEADER, CHROME_TONEMAP, FIELD_FRAGMENT, FIELD_VERTEX, STUDIO_FRAGMENT, STUDIO_VERTEX } from './shaders';

type RGB = [number, number, number];
type RGBA = [number, number, number, number];

interface Field {
  bg: RGB;
  gradient: RGBA[];
  orbs: RGB[];
  textured: number;
}

const hexToRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;

/** Reads `from-[#7b75b4]/90 …` class strings, so CSS and WebGL share one palette. */
const parseGradient = (classes: string): RGBA[] =>
  [...classes.matchAll(/\[(#[0-9a-f]{6})\]\/(\d+)/gi)].map((m) => [...hexToRgb(m[1]), Number(m[2]) / 100] as RGBA);

const buildFields = (mode: Mode) =>
  Object.fromEntries(
    MESH_VIEWS.map((view) => {
      const palette = MESH_PALETTES[view];
      const field: Field = {
        bg: hexToRgb(mode === 'dark' ? palette.darkBg : palette.pageBg.match(/#[0-9a-f]{6}/i)![0]),
        gradient: parseGradient(mode === 'dark' ? palette.darkGradient : palette.pageGradient),
        orbs: palette.orbs[mode].map(hexToRgb),
        textured: palette.textured ? 0.2 : 0,
      };
      return [view, field];
    })
  ) as Record<MainView, Field>;

const FIELDS: Record<Mode, Record<MainView, Field>> = { light: buildFields('light'), dark: buildFields('dark') };

/** Shadow → highlight colours of the logo. */
const RAMPS: Record<Mode, Record<MainView, string[]>> = {
  light: {
    add: ['#e58b62', '#f6c08e', '#fbdcc1', '#fffcef'],
    database: ['#9187c6', '#dccede', '#eee4ec', '#fffcef'],
    search: ['#45929a', '#a0cbcb', '#d2e8e4', '#fffcef'],
  },
  dark: {
    add: ['#5a1d16', '#7a2a22', '#8c3f31', '#934536'],
    database: ['#2a2560', '#3e3580', '#5a4f9a', '#7d6cbd'],
    search: ['#0a2f36', '#11434b', '#1a5459', '#1f5a5c'],
  },
};
const HAZE: Record<MainView, number> = { add: 0.04, database: 0.22, search: 0.22 };

const REST_POSE = { x: -0.33, y: -0.45, z: 0.06 };
const pageEase = cubicBezier(0.645, 0.045, 0.355, 1);

/** Seconds without input before the scene slows down and stops drawing. */
const IDLE_AFTER = 20;

interface BrandSceneOptions {
  canvas: HTMLCanvasElement;
  view: MainView;
  reducedMotion: boolean;
  onFirstFrame?: () => void;
  onLost?: () => void;
}

export interface BrandScene {
  setView(view: MainView): void;
  setPointer(x: number, y: number): void;
  setActive(active: boolean): void;
  /** Any sign of life from the person: brings the scene back from its idle rest. */
  wake(): void;
  dispose(): void;
}

function createStudio(renderer: WebGLRenderer) {
  const generator = new PMREMGenerator(renderer);
  const room = new Scene();
  const geometry = new SphereGeometry(10, 64, 32);
  const material = new ShaderMaterial({
    vertexShader: STUDIO_VERTEX,
    fragmentShader: STUDIO_FRAGMENT,
    side: BackSide,
    depthWrite: false,
  });
  room.add(new Mesh(geometry, material));
  const texture = generator.fromScene(room, 0, 0.1, 100).texture;
  geometry.dispose();
  material.dispose();
  generator.dispose();
  return texture;
}

function createLogoGeometry() {
  const shapes: Shape[] = [];
  new SVGLoader().parse(LOGO_SVG).paths.forEach((path) => shapes.push(...SVGLoader.createShapes(path)));
  const extruded = new ExtrudeGeometry(shapes, {
    depth: 74,
    curveSegments: 24,
    bevelEnabled: true,
    bevelThickness: 9,
    bevelSize: 9,
    bevelOffset: -9,
    bevelSegments: 10,
  });
  extruded.center();
  const geometry = toCreasedNormals(extruded, Math.PI / 5);
  extruded.dispose();
  return geometry;
}

export function createBrandScene({ canvas, view, reducedMotion, onFirstFrame, onLost }: BrandSceneOptions): BrandScene {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const frameMs = 1000 / (small ? 30 : 45);
  /** The logo leans with the scroll of a wheel. A flick of the finger would make it jump. */
  const lean = window.matchMedia('(pointer: coarse)').matches ? 0 : 0.004;

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1 : 1.25));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  const handleLost = (event: Event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleLost);

  const scene = new Scene();
  const studio = createStudio(renderer);

  // --- Gradient field -------------------------------------------------------
  let target: Field = FIELDS[getMode()][view];
  const current = {
    bg: new Color().setRGB(...target.bg),
    gradient: target.gradient.map((stop) => new Vector4(...stop)),
    orbs: target.orbs.map((rgb) => new Color().setRGB(...rgb)),
    texture: target.textured,
  };
  const field = {
    uRes: { value: new Vector2(1, 1) },
    uBg: { value: new Vector3() },
    uGrad: { value: [new Vector4(), new Vector4(), new Vector4()] },
    uOrbColor: { value: Array.from({ length: 5 }, () => new Vector3()) },
    uOrb: { value: Array.from({ length: 5 }, () => new Vector4()) },
    uOrbAlpha: { value: [1, 1, 1, 1, 1] },
    uTex: { value: new TextureLoader().load(textureUrl) },
    uTexAmount: { value: 0 },
  };
  const fieldMaterial = new ShaderMaterial({
    vertexShader: FIELD_VERTEX,
    fragmentShader: FIELD_FRAGMENT,
    uniforms: field,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const fieldMesh = new Mesh(new PlaneGeometry(2, 2), fieldMaterial);
  fieldMesh.frustumCulled = false;
  fieldMesh.renderOrder = -1;
  scene.add(fieldMesh);

  // --- Logo -----------------------------------------------------------------
  const logoGeometry = createLogoGeometry();
  const logoMaterial = new MeshStandardMaterial({
    color: '#ffffff',
    metalness: 1,
    roughness: 0.1,
    envMap: studio,
    envMapIntensity: 1,
  });
  const rampFor = (v: MainView) => RAMPS[getMode()][v].map((hex) => new Color(hex));
  let targetRamp = rampFor(view);
  const chrome = {
    uHaze: { value: new Color() },
    uHazeAmount: { value: HAZE[view] },
    uDark: { value: getMode() === 'dark' ? 1 : 0 },
    uRamp: { value: rampFor(view) },
  };
  logoMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, chrome);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', CHROME_HEADER)
      .replace('#include <tonemapping_fragment>', CHROME_TONEMAP);
  };
  const logo = new Mesh(logoGeometry, logoMaterial);
  const rig = new Group();
  rig.add(logo);
  scene.add(rig);

  const camera = new PerspectiveCamera(18, 1, 0.1, 100);
  camera.position.set(0, 0, 17);
  let width = 1;
  let height = 1;
  // The canvas is measured, not the window: a phone's window changes height as the address bar comes and goes.
  const resize = () => {
    const nextWidth = Math.max(1, canvas.clientWidth);
    const nextHeight = Math.max(1, canvas.clientHeight);
    if (nextWidth === width && nextHeight === height) return false;
    width = nextWidth;
    height = nextHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    field.uRes.value.set(width, height);
    const visibleHeight = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    const logoWidth = (width < 768 ? 0.96 : 0.62) * visibleHeight * camera.aspect;
    const scale = Math.min(logoWidth / 264, (0.7 * visibleHeight) / 223);
    logo.scale.set(scale, -scale, scale);
    return true;
  };
  resize();

  // --- State ----------------------------------------------------------------
  let active = true;
  let request = 0;
  let last = 0;
  let firstFrame = true;
  let stillFrames = 0;
  /** Drift clock in seconds. It slows down to a stop when nobody is around. */
  let time = 0;
  let speed = 1;
  let lastInput = performance.now();
  let transition: { start: number; done: number } | null = null;
  let scrollSpeed = 0;
  let lastScroll = window.scrollY;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const scratch = new Color();
  const scratch4 = new Vector4();

  const paintField = (mix: number) => {
    current.bg.lerp(scratch.setRGB(...target.bg), mix);
    field.uBg.value.set(current.bg.r, current.bg.g, current.bg.b);
    target.gradient.forEach((stop, i) => {
      current.gradient[i].lerp(scratch4.set(...stop), mix);
      field.uGrad.value[i].copy(current.gradient[i]);
    });
    target.orbs.forEach((rgb, i) => {
      const color = current.orbs[i].lerp(scratch.setRGB(...rgb), mix);
      field.uOrbColor.value[i].set(color.r, color.g, color.b);
    });
    current.texture += (target.textured - current.texture) * mix;
    field.uTexAmount.value = current.texture;
    orbsAt(time, width, height, reducedMotion).forEach((orb, i) => {
      field.uOrb.value[i].set(orb.cx, orb.cy, orb.r, orb.sigma);
      field.uOrbAlpha.value[i] = orb.opacity;
    });
    chrome.uRamp.value.forEach((color, i) => color.lerp(targetRamp[i], mix));
    chrome.uHaze.value.copy(current.bg).convertSRGBToLinear();
    chrome.uHazeAmount.value += (HAZE[view] - chrome.uHazeAmount.value) * mix;
  };

  /** Share of the remaining distance to cover this frame, following the page curve. */
  const transitionStep = (now: number) => {
    if (!transition) return 1;
    const progress = (now - transition.start) / (DUR.scene * 1000);
    if (progress >= 1) {
      transition = null;
      return 1;
    }
    const eased = pageEase(Math.max(0, progress));
    const step = (eased - transition.done) / (1 - transition.done);
    transition.done = eased;
    return step;
  };

  const frame = (now: number) => {
    request = 0;
    if (!active) return;
    if (now - last < frameMs) {
      request = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
    last = now;
    const follow = 1 - Math.exp(-dt / 0.55);

    const idle = now - lastInput > IDLE_AFTER * 1000;
    speed += ((idle ? 0 : 1) - speed) * follow;
    time += dt * speed;

    paintField(transitionStep(now));

    const scroll = window.scrollY;
    scrollSpeed += ((scroll - lastScroll) / Math.max(dt * 60, 0.5) - scrollSpeed) * Math.min(1, follow * 3);
    lastScroll = scroll;
    pointer.x += (pointer.tx - pointer.x) * follow;
    pointer.y += (pointer.ty - pointer.y) * follow;

    if (reducedMotion) {
      rig.rotation.set(REST_POSE.x, REST_POSE.y, REST_POSE.z);
      rig.position.set(0, 0.05, 0);
    } else {
      rig.rotation.set(
        REST_POSE.x + Math.sin(time * 0.21) * 0.06 + pointer.y * 0.1 + scrollSpeed * lean,
        REST_POSE.y + Math.sin(time * 0.17) * 0.22 + pointer.x * 0.16,
        REST_POSE.z + Math.sin(time * 0.13) * 0.025
      );
      rig.position.set(Math.sin(time * 0.11) * 0.08, 0.05 + Math.sin(time * 0.5) * 0.07, 0);
    }
    renderer.render(scene, camera);

    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
    const resting = idle && speed < 0.01 && !transition;
    if (reducedMotion ? stillFrames-- > 0 || transition : !resting) request = requestAnimationFrame(frame);
  };

  const run = (frames = 120) => {
    stillFrames = frames;
    if (!request && active) request = requestAnimationFrame(frame);
  };

  const handleResize = () => {
    if (!resize()) return;
    // Resizing empties the canvas, so it is drawn again before anyone sees it.
    paintField(0);
    renderer.render(scene, camera);
    run(2);
  };
  window.addEventListener('resize', handleResize);

  const retarget = () => {
    target = FIELDS[getMode()][view];
    targetRamp = rampFor(view);
  };

  /** The mode changes under a view transition, so the new palette is drawn at once. */
  const handleTheme = () => {
    retarget();
    transition = null;
    chrome.uDark.value = getMode() === 'dark' ? 1 : 0;
    paintField(1);
    renderer.render(scene, camera);
    run();
  };
  window.addEventListener(THEME_EVENT, handleTheme);

  run();

  return {
    setView(next) {
      if (next === view) return;
      view = next;
      retarget();
      transition = { start: performance.now(), done: 0 };
      lastInput = performance.now();
      run();
    },
    setPointer(x, y) {
      if (reducedMotion) return;
      pointer.tx = x;
      pointer.ty = y;
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        lastScroll = window.scrollY;
        lastInput = performance.now();
        run();
      } else if (request) {
        cancelAnimationFrame(request);
        request = 0;
      }
    },
    wake() {
      lastInput = performance.now();
      if (!reducedMotion) run();
    },
    dispose() {
      active = false;
      if (request) cancelAnimationFrame(request);
      window.removeEventListener(THEME_EVENT, handleTheme);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleLost);
      logoGeometry.dispose();
      logoMaterial.dispose();
      fieldMaterial.dispose();
      field.uTex.value.dispose();
      studio.dispose();
      renderer.dispose();
    },
  };
}
