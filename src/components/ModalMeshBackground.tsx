import React, { memo } from 'react';
import { MainView } from '../types';

interface ModalMeshBackgroundProps {
  view?: MainView;
}

/**
 * Animated gradient mesh background for pop-up modal boxes.
 * Seamlessly matches the active view's palette (Database, Add, or Search),
 * motion, and film-grain tactile texture, replacing the previous flat orange.
 */
export const ModalMeshBackground: React.FC<ModalMeshBackgroundProps> = memo(({
  view = 'database'
}) => {
  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none z-0 transition-colors duration-500 ${
        view === 'database'
          ? 'bg-[#7b75b4]'
          : view === 'search'
          ? 'bg-[#207686]'
          : 'bg-[#f0867b]'
      }`}
      aria-hidden="true"
    >
      {/* 1. ADD VIEW (Warm Orange / Coral / Apricot / Ivory) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          view === 'add' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#f0867b]/90 via-[#f2a68a]/90 to-[#fcd29b]/80" />
        <div
          className="absolute inset-0 opacity-15 mix-blend-soft-light bg-cover bg-center"
          style={{ backgroundImage: "url('/assets/aistudio/imagen_31552886.png')" }}
        />
        <div className="mesh-orb mesh-orb-ivory absolute -top-[20%] -right-[15%] w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] rounded-full bg-[#fafbf6] blur-[60px] sm:blur-[90px] will-change-transform" />
        <div className="mesh-orb mesh-orb-coral absolute -top-[25%] -left-[20%] w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full bg-[#f0867b] blur-[65px] sm:blur-[95px] will-change-transform" />
        <div className="mesh-orb mesh-orb-apricot absolute -bottom-[20%] -left-[15%] w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full bg-[#fcd29b] blur-[60px] sm:blur-[90px] will-change-transform" />
        <div className="mesh-orb mesh-orb-salmon absolute -bottom-[20%] -right-[15%] w-[400px] h-[400px] sm:w-[540px] sm:h-[540px] rounded-full bg-[#f2a68a] blur-[70px] sm:blur-[100px] will-change-transform" />
        <div className="mesh-orb mesh-orb-center absolute top-[25%] left-[25%] w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] rounded-full bg-[#f6bea6] opacity-70 blur-[55px] sm:blur-[85px] will-change-transform" />
      </div>

      {/* 2. DATABASE VIEW (Violet / Lavender / Dusty Rose / Ivory) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          view === 'database' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#7b75b4]/95 via-[#c2b2d7]/90 to-[#e9d3d1]/85" />
        <div className="mesh-orb mesh-orb-ivory absolute -top-[20%] -right-[15%] w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] rounded-full bg-[#f5f0ef] blur-[60px] sm:blur-[90px] will-change-transform" />
        <div className="mesh-orb mesh-orb-coral absolute -top-[25%] -left-[20%] w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full bg-[#7b75b4] blur-[65px] sm:blur-[95px] will-change-transform" />
        <div className="mesh-orb mesh-orb-apricot absolute -bottom-[20%] -left-[15%] w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full bg-[#e9d3d1] blur-[60px] sm:blur-[90px] will-change-transform" />
        <div className="mesh-orb mesh-orb-salmon absolute -bottom-[20%] -right-[15%] w-[400px] h-[400px] sm:w-[540px] sm:h-[540px] rounded-full bg-[#c2b2d7] blur-[70px] sm:blur-[100px] will-change-transform" />
        <div className="mesh-orb mesh-orb-center absolute top-[25%] left-[25%] w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] rounded-full bg-[#d8c6de] opacity-70 blur-[55px] sm:blur-[85px] will-change-transform" />
      </div>

      {/* 3. SEARCH VIEW (Deep Teal / Medium Teal / Pale Teal / Soft Ivory) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          view === 'search' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#207686]/95 via-[#428d96]/90 to-[#91c0c4]/85" />
        <div className="mesh-orb mesh-orb-ivory absolute -top-[20%] -right-[15%] w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] rounded-full bg-[#e9edd7] blur-[60px] sm:blur-[90px] will-change-transform" />
        <div className="mesh-orb mesh-orb-coral absolute -top-[25%] -left-[20%] w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full bg-[#207686] blur-[65px] sm:blur-[95px] will-change-transform" />
        <div className="mesh-orb mesh-orb-apricot absolute -bottom-[20%] -left-[15%] w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full bg-[#91c0c4] blur-[60px] sm:blur-[90px] will-change-transform" />
        <div className="mesh-orb mesh-orb-salmon absolute -bottom-[20%] -right-[15%] w-[400px] h-[400px] sm:w-[540px] sm:h-[540px] rounded-full bg-[#428d96] blur-[70px] sm:blur-[100px] will-change-transform" />
        <div className="mesh-orb mesh-orb-center absolute top-[25%] left-[25%] w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] rounded-full bg-[#b3d7d8] opacity-70 blur-[55px] sm:blur-[85px] will-change-transform" />
      </div>

      {/* 4. TACTILE FILM GRAIN OVERLAYS */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.22] select-none"
        style={{
          backgroundImage: "url('/assets/noise.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '160px 160px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-[0.12] select-none"
        style={{
          backgroundImage: "url('/assets/noise.png')",
          backgroundRepeat: 'repeat',
          backgroundSize: '80px 80px',
        }}
      />

      {/* Subtle depth shade to guarantee crisp readability */}
      <div className="absolute inset-0 pointer-events-none bg-black/10 select-none" />
    </div>
  );
});

ModalMeshBackground.displayName = 'ModalMeshBackground';
