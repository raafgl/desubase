/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface Window {
  /** Present only when the app runs as a Claude artifact. */
  claude?: { use<T>(capability: string): Promise<T | null> };
}
