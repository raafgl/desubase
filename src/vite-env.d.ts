/// <reference types="vite/client" />

interface Window {
  /** Present only when the app runs as a Claude artifact. */
  claude?: { use<T>(capability: string): Promise<T | null> };
}
