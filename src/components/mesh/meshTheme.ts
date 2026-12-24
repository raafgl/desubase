import type { MainView } from '../../types';
import type { Mode } from '../../lib/theme';

/**
 * Single source of truth for the three section palettes and the orb layouts,
 * shared by the page, the rails, the modals and the 3D scene.
 */

export type MeshVariant = 'page' | 'modal';

export interface OrbSpec {
  /** Animation + position + size classes (unchanged from the original markup). */
  className: string;
  /** Blur std-dev in px below / from the `sm` breakpoint (the old `blur-[x] sm:blur-[y]`). */
  blur: [number, number];
}

interface Palette {
  /** Orb colours per mode: ivory, coral, apricot, salmon, centre. */
  orbs: Record<Mode, string[]>;
  /** Dark counterparts of `pageBg` and `pageGradient`, read by the 3D scene (CSS remaps the classes itself). */
  darkBg: string;
  darkGradient: string;
  pageBg: string;
  modalBg: string;
  pageGradient: string;
  modalGradient: string;
  textured: boolean;
}

export const MESH_PALETTES: Record<MainView, Palette> = {
  add: {
    orbs: {
      light: ['#fafbf6', '#f0867b', '#fcd29b', '#f2a68a', '#f6bea6'],
      dark: ['#a24e3e', '#7a2a22', '#8f4a22', '#5a1d16', '#9b4636'],
    },
    darkBg: '#5a1d16',
    darkGradient: 'from-[#7a2a22]/80 via-[#5a1d16]/85 to-[#8f4a22]/70',
    pageBg: 'bg-[#f2a68a]',
    modalBg: 'bg-[#f0867b]',
    pageGradient: 'from-[#f0867b]/80 via-[#f2a68a]/85 to-[#fcd29b]/70',
    modalGradient: 'from-[#f0867b]/90 via-[#f2a68a]/90 to-[#fcd29b]/80',
    textured: true,
  },
  database: {
    orbs: {
      light: ['#f5f0ef', '#7b75b4', '#e9d3d1', '#c2b2d7', '#d8c6de'],
      dark: ['#7d6cbd', '#2a2560', '#5a3a6e', '#3e3580', '#4b3d7a'],
    },
    darkBg: '#3e3580',
    darkGradient: 'from-[#2a2560]/90 via-[#3e3580]/85 to-[#5a3a6e]/80',
    pageBg: 'bg-[#c2b2d7]',
    modalBg: 'bg-[#7b75b4]',
    pageGradient: 'from-[#7b75b4]/90 via-[#c2b2d7]/85 to-[#e9d3d1]/80',
    modalGradient: 'from-[#7b75b4]/95 via-[#c2b2d7]/90 to-[#e9d3d1]/85',
    textured: false,
  },
  search: {
    orbs: {
      light: ['#e9edd7', '#207686', '#91c0c4', '#428d96', '#b3d7d8'],
      dark: ['#1d5550', '#0a2f36', '#1d5c63', '#11434b', '#1f5d60'],
    },
    darkBg: '#11434b',
    darkGradient: 'from-[#0a2f36]/90 via-[#11434b]/85 to-[#1d5c63]/80',
    pageBg: 'bg-[#428d96]',
    modalBg: 'bg-[#207686]',
    pageGradient: 'from-[#207686]/90 via-[#428d96]/85 to-[#91c0c4]/80',
    modalGradient: 'from-[#207686]/95 via-[#428d96]/90 to-[#91c0c4]/85',
    textured: false,
  },
};

export const ORB_LAYOUTS: Record<MeshVariant, OrbSpec[]> = {
  page: [
    {
      className: 'mesh-orb-ivory -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px]',
      blur: [90, 120],
    },
    {
      className: 'mesh-orb-coral -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px]',
      blur: [95, 130],
    },
    {
      className: 'mesh-orb-apricot -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px]',
      blur: [90, 120],
    },
    {
      className: 'mesh-orb-salmon -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px]',
      blur: [100, 140],
    },
    {
      className: 'mesh-orb-center top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] opacity-70',
      blur: [90, 115],
    },
  ],
  modal: [
    {
      className: 'mesh-orb-ivory -top-[20%] -right-[15%] w-[360px] h-[360px] sm:w-[500px] sm:h-[500px]',
      blur: [60, 90],
    },
    {
      className: 'mesh-orb-coral -top-[25%] -left-[20%] w-[380px] h-[380px] sm:w-[520px] sm:h-[520px]',
      blur: [65, 95],
    },
    {
      className: 'mesh-orb-apricot -bottom-[20%] -left-[15%] w-[340px] h-[340px] sm:w-[480px] sm:h-[480px]',
      blur: [60, 90],
    },
    {
      className: 'mesh-orb-salmon -bottom-[20%] -right-[15%] w-[400px] h-[400px] sm:w-[540px] sm:h-[540px]',
      blur: [70, 100],
    },
    {
      className: 'mesh-orb-center top-[25%] left-[25%] w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] opacity-70',
      blur: [55, 85],
    },
  ],
};

export const NOISE_SIZES: Record<MeshVariant, [number, number]> = {
  page: [180, 90],
  modal: [160, 80],
};

export const MESH_VIEWS: MainView[] = ['add', 'database', 'search'];
