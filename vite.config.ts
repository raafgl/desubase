import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative addresses: the same build works at the root of a site and inside a folder, as on GitHub Pages.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'theme-init.js'],
      workbox: {
        // Everything, the Excel reader included, so that the app works offline.
        globPatterns: ['**/*.{js,css,html,webp,png,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: 'Desubase',
        short_name: 'Desubase',
        lang: 'es',
        description: 'Catálogo personal de lecturas de manga',
        theme_color: '#c9bad9',
        background_color: '#c9bad9',
        display: 'standalone',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          // Without round corners: Android cuts it in the shape of its other icons.
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // The names of these addresses are read in `src/lib/entry.ts`.
        shortcuts: [
          { name: 'Añadir', url: './?view=add', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Buscar', url: './?view=search', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
        ],
        share_target: { action: './', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
      },
    }),
  ],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        // Libraries change far less often than the app: they stay in the browser's cache between versions.
        manualChunks: {
          react: ['react', 'react-dom', 'react-dom/client'],
          motion: ['motion/react'],
          dexie: ['dexie'],
        },
      },
    },
  },
  server: { port: 3000, host: '0.0.0.0', strictPort: true },
  preview: { port: 3000, host: '0.0.0.0', strictPort: true },
});
