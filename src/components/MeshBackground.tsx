import React, { memo } from 'react';
import { MainView } from '../types';
import { ViewportMesh } from './mesh/MeshLayers';
import { MESH_PALETTES } from './mesh/meshTheme';

/**
 * Fixed, full-viewport animated gradient mesh behind the whole app.
 * Palette follows the active main view and cross-fades over 1s.
 */
export const MeshBackground: React.FC<{ view: MainView }> = memo(({ view }) => (
  <div
    className={`fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none transition-colors duration-1000 ${MESH_PALETTES[view].pageBg}`}
    aria-hidden="true"
  >
    <ViewportMesh view={view} fadeMs={1000} />
  </div>
));

MeshBackground.displayName = 'MeshBackground';
