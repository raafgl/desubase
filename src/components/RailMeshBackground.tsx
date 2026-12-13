import React, { memo } from 'react';
import { MainView } from '../types';

interface RailMeshBackgroundProps {
  view: MainView;
  isExpanded: boolean;
  side: 'left' | 'right';
}

/**
 * Renders an opaque slice of the exact same full-screen animated gradient mesh as the web background,
 * perfectly matched in scale, orb positions, motion, and film grain texture.
 * Ensures 100% legibility inside expanded rails without visual disconnect from the main page.
 */
export const RailMeshBackground: React.FC<RailMeshBackgroundProps> = memo(({
  view,
  isExpanded,
  side
}) => {
  return (
    <div
      className={`absolute top-0 ${side === 'left' ? 'left-0' : 'right-0'} w-screen h-screen pointer-events-none transition-opacity duration-300 overflow-hidden select-none ${
        isExpanded ? 'opacity-100' : 'opacity-0'
      } ${
        view === 'database' ? 'bg-[#c2b2d7]' : view === 'search' ? 'bg-[#428d96]' : 'bg-[#f2a68a]'
      }`}
      aria-hidden="true"
    >
      {/* ========================================================
          1. ADD VIEW: Same scale & orbs as global mesh
          ======================================================== */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          view === 'add' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#f0867b]/80 via-[#f2a68a]/85 to-[#fcd29b]/70" />
        <div
          className="absolute inset-0 opacity-20 mix-blend-soft-light bg-cover bg-center"
          style={{ backgroundImage: "url('/assets/aistudio/imagen_31552886.png')" }}
        />
        <div className="mesh-orb mesh-orb-ivory absolute -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px] rounded-full bg-[#fafbf6] blur-[90px] sm:blur-[120px] will-change-transform" />
        <div className="mesh-orb mesh-orb-coral absolute -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px] rounded-full bg-[#f0867b] blur-[95px] sm:blur-[130px] will-change-transform" />
        <div className="mesh-orb mesh-orb-apricot absolute -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px] rounded-full bg-[#fcd29b] blur-[90px] sm:blur-[120px] will-change-transform" />
        <div className="mesh-orb mesh-orb-salmon absolute -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full bg-[#f2a68a] blur-[100px] sm:blur-[140px] will-change-transform" />
        <div className="mesh-orb mesh-orb-center absolute top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-[#f6bea6] opacity-70 blur-[90px] sm:blur-[115px] will-change-transform" />
      </div>

      {/* ========================================================
          2. DATABASE VIEW: Same scale & orbs as global mesh
          ======================================================== */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          view === 'database' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#7b75b4]/90 via-[#c2b2d7]/85 to-[#e9d3d1]/80" />
        <div className="mesh-orb mesh-orb-ivory absolute -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px] rounded-full bg-[#f5f0ef] blur-[90px] sm:blur-[120px] will-change-transform" />
        <div className="mesh-orb mesh-orb-coral absolute -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px] rounded-full bg-[#7b75b4] blur-[95px] sm:blur-[130px] will-change-transform" />
        <div className="mesh-orb mesh-orb-apricot absolute -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px] rounded-full bg-[#e9d3d1] blur-[90px] sm:blur-[120px] will-change-transform" />
        <div className="mesh-orb mesh-orb-salmon absolute -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full bg-[#c2b2d7] blur-[100px] sm:blur-[140px] will-change-transform" />
        <div className="mesh-orb mesh-orb-center absolute top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-[#d8c6de] opacity-70 blur-[90px] sm:blur-[115px] will-change-transform" />
      </div>

      {/* ========================================================
          3. SEARCH VIEW: Same scale & orbs as global mesh
          ======================================================== */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          view === 'search' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#207686]/90 via-[#428d96]/85 to-[#91c0c4]/80" />
        <div className="mesh-orb mesh-orb-ivory absolute -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px] rounded-full bg-[#e9edd7] blur-[90px] sm:blur-[120px] will-change-transform" />
        <div className="mesh-orb mesh-orb-coral absolute -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px] rounded-full bg-[#207686] blur-[95px] sm:blur-[130px] will-change-transform" />
        <div className="mesh-orb mesh-orb-apricot absolute -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px] rounded-full bg-[#91c0c4] blur-[90px] sm:blur-[120px] will-change-transform" />
        <div className="mesh-orb mesh-orb-salmon absolute -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full bg-[#428d96] blur-[100px] sm:blur-[140px] will-change-transform" />
        <div className="mesh-orb mesh-orb-center absolute top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-[#b3d7d8] opacity-70 blur-[90px] sm:blur-[115px] will-change-transform" />
      </div>

      {/* ========================================================
          4. TACTILE FILM GRAIN OVERLAYS
          Identical texture and opacity as global background
          ======================================================== */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.22] select-none"
        style={{
          backgroundImage: "url('/assets/noise.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '180px 180px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-[0.12] select-none"
        style={{
          backgroundImage: "url('/assets/noise.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '90px 90px',
        }}
      />
    </div>
  );
});

RailMeshBackground.displayName = 'RailMeshBackground';
