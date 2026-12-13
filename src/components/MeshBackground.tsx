import React, { memo } from 'react';

interface MeshBackgroundProps {
  view: 'database' | 'search' | 'add';
}

/**
 * High-performance, GPU-accelerated organic Animated Mesh Gradient background
 * with 4 distinct floating color tones (for 'add' view) and an ultra-fine grain/noise texture overlay.
 */
export const MeshBackground: React.FC<MeshBackgroundProps> = memo(({ view }) => {
  return (
    <div
      className={`fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none transition-colors duration-1000 ${
        view === 'database' ? 'bg-[#c2b2d7]' : view === 'search' ? 'bg-[#428d96]' : 'bg-[#f2a68a]'
      }`}
      aria-hidden="true"
    >
      {/* ========================================================
          1. ADD VIEW: Dynamic 4-Tone Animated Mesh Gradient
          ======================================================== */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
          view === 'add' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Soft base gradient foundation */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#f0867b]/80 via-[#f2a68a]/85 to-[#fcd29b]/70" />

        {/* Static high-fidelity reference blend backing */}
        <div
          className="absolute inset-0 opacity-20 mix-blend-soft-light bg-cover bg-center"
          style={{ backgroundImage: "url('/assets/aistudio/imagen_31552886.png')" }}
        />

        {/* Orb 1: Ivory / Cream highlight (#fafbf6) - Top-Right corner */}
        <div
          className="mesh-orb mesh-orb-ivory absolute -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px] rounded-full bg-[#fafbf6] blur-[90px] sm:blur-[120px] will-change-transform"
        />

        {/* Orb 2: Coral rose / Red-orange (#f0867b) - Top-Left corner */}
        <div
          className="mesh-orb mesh-orb-coral absolute -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px] rounded-full bg-[#f0867b] blur-[95px] sm:blur-[130px] will-change-transform"
        />

        {/* Orb 3: Golden apricot warmth (#fcd29b) - Bottom-Left corner */}
        <div
          className="mesh-orb mesh-orb-apricot absolute -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px] rounded-full bg-[#fcd29b] blur-[90px] sm:blur-[120px] will-change-transform"
        />

        {/* Orb 4: Salmon peach base (#f2a68a) - Bottom-Right / Center */}
        <div
          className="mesh-orb mesh-orb-salmon absolute -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full bg-[#f2a68a] blur-[100px] sm:blur-[140px] will-change-transform"
        />

        {/* Center organic accent glow for soft diagonal blend */}
        <div
          className="mesh-orb mesh-orb-center absolute top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-[#f6bea6] opacity-70 blur-[90px] sm:blur-[115px] will-change-transform"
        />
      </div>

      {/* ========================================================
          2. DATABASE VIEW: Dynamic 4-Tone Animated Mesh Gradient
             Palette: #7b75b4 / #c2b2d7 / #e9d3d1 / #f5f0ef
          ======================================================== */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
          view === 'database' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Soft base gradient foundation */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#7b75b4]/90 via-[#c2b2d7]/85 to-[#e9d3d1]/80" />

        {/* Orb 1: Ivory / Cream highlight (#f5f0ef) - Top-Right corner */}
        <div
          className="mesh-orb mesh-orb-ivory absolute -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px] rounded-full bg-[#f5f0ef] blur-[90px] sm:blur-[120px] will-change-transform"
        />

        {/* Orb 2: Deep lavender purple (#7b75b4) - Top-Left corner */}
        <div
          className="mesh-orb mesh-orb-coral absolute -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px] rounded-full bg-[#7b75b4] blur-[95px] sm:blur-[130px] will-change-transform"
        />

        {/* Orb 3: Dusty rose / blush (#e9d3d1) - Bottom-Left corner */}
        <div
          className="mesh-orb mesh-orb-apricot absolute -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px] rounded-full bg-[#e9d3d1] blur-[90px] sm:blur-[120px] will-change-transform"
        />

        {/* Orb 4: Soft lilac / mauve (#c2b2d7) - Bottom-Right / Center */}
        <div
          className="mesh-orb mesh-orb-salmon absolute -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full bg-[#c2b2d7] blur-[100px] sm:blur-[140px] will-change-transform"
        />

        {/* Center organic accent glow for soft diagonal blend */}
        <div
          className="mesh-orb mesh-orb-center absolute top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-[#d8c6de] opacity-70 blur-[90px] sm:blur-[115px] will-change-transform"
        />
      </div>

      {/* ========================================================
          3. SEARCH VIEW: Dynamic 4-Tone Animated Mesh Gradient
             Palette: #207686 / #428d96 / #91c0c4 / #e9edd7
          ======================================================== */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
          view === 'search' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Soft base gradient foundation */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#207686]/90 via-[#428d96]/85 to-[#91c0c4]/80" />

        {/* Orb 1: Warm ivory green / Light sage (#e9edd7) - Top-Right corner */}
        <div
          className="mesh-orb mesh-orb-ivory absolute -top-[12%] -right-[10%] w-[68vw] h-[68vw] max-w-[950px] max-h-[950px] rounded-full bg-[#e9edd7] blur-[90px] sm:blur-[120px] will-change-transform"
        />

        {/* Orb 2: Deep ocean teal (#207686) - Top-Left corner */}
        <div
          className="mesh-orb mesh-orb-coral absolute -top-[18%] -left-[14%] w-[70vw] h-[70vw] max-w-[980px] max-h-[980px] rounded-full bg-[#207686] blur-[95px] sm:blur-[130px] will-change-transform"
        />

        {/* Orb 3: Soft mint / aqua ice (#91c0c4) - Bottom-Left corner */}
        <div
          className="mesh-orb mesh-orb-apricot absolute -bottom-[16%] -left-[12%] w-[65vw] h-[65vw] max-w-[920px] max-h-[920px] rounded-full bg-[#91c0c4] blur-[90px] sm:blur-[120px] will-change-transform"
        />

        {/* Orb 4: Medium cyan teal (#428d96) - Bottom-Right / Center */}
        <div
          className="mesh-orb mesh-orb-salmon absolute -bottom-[14%] -right-[10%] w-[75vw] h-[75vw] max-w-[1000px] max-h-[1000px] rounded-full bg-[#428d96] blur-[100px] sm:blur-[140px] will-change-transform"
        />

        {/* Center organic accent glow for soft diagonal blend */}
        <div
          className="mesh-orb mesh-orb-center absolute top-[30%] left-[30%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-[#b3d7d8] opacity-70 blur-[90px] sm:blur-[115px] will-change-transform"
        />
      </div>

      {/* ========================================================
          4. TACTILE FILM GRAIN / NOISE OVERLAY
          Noticeable, authentic monochromatic film grain texture
          ======================================================== */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.22] select-none"
        style={{
          backgroundImage: "url('/assets/noise.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '180px 180px',
        }}
        aria-hidden="true"
      />
      {/* Secondary micro-contrast layer for crispness */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-[0.12] select-none"
        style={{
          backgroundImage: "url('/assets/noise.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '90px 90px',
        }}
        aria-hidden="true"
      />
    </div>
  );
});

MeshBackground.displayName = 'MeshBackground';
