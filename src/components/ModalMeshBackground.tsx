import React, { memo } from 'react';
import { MainView } from '../types';
import { ModalMesh } from './mesh/MeshLayers';
import { MESH_PALETTES } from './mesh/meshTheme';

/**
 * Animated gradient mesh for modal panels, matching the active view's palette.
 * Modals only mount this while open, so only one palette is ever rendered.
 */
export const ModalMeshBackground: React.FC<{ view?: MainView }> = memo(({ view = 'database' }) => (
  <div
    className={`absolute inset-0 pointer-events-none overflow-hidden select-none z-0 transition-colors duration-500 ${MESH_PALETTES[view].modalBg}`}
    aria-hidden="true"
  >
    <ModalMesh view={view} />
  </div>
));

ModalMeshBackground.displayName = 'ModalMeshBackground';
