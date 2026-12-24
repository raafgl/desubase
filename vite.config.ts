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
        globPatterns: ['**/*.{js,css,html,webp,png}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: 'Desubase',
        short_name: 'Desubase',
        description: 'Catálogo personal de lecturas de manga',
        theme_color: '#c9bad9',
        background_color: '#c9bad9',
        display: 'standalone',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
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
