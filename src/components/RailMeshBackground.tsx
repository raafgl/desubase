import React, { memo } from 'react';
import { MainView } from '../types';
import { ViewportMesh } from './mesh/MeshLayers';
import { MESH_PALETTES } from './mesh/meshTheme';

interface RailMeshBackgroundProps {
  view: MainView;
  isExpanded: boolean;
  side: 'left' | 'right';
}

/**
 * Opaque, viewport-sized copy of the page mesh used behind an expanded rail so
 * its content stays legible. Orbs are only mounted while the rail is open
 * (plus its 300ms fade-out); a closed rail costs nothing.
 */
export const RailMeshBackground: React.FC<RailMeshBackgroundProps> = memo(({ view, isExpanded, side }) => (
  <div
    className={`absolute top-0 ${side === 'left' ? 'left-0' : 'right-0'} w-screen h-screen pointer-events-none transition-opacity duration-300 overflow-hidden select-none ${
      isExpanded ? 'opacity-100' : 'opacity-0'
    } ${MESH_PALETTES[view].pageBg}`}
    aria-hidden="true"
  >
    <ViewportMesh view={view} fadeMs={isExpanded ? 500 : 300} active={isExpanded} />
  </div>
));

RailMeshBackground.displayName = 'RailMeshBackground';
