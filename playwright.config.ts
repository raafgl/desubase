import { defineConfig, devices } from '@playwright/test';

/** Goes through the built app, with a made-up collection and a GitHub of its own. Run `npm run build` first. */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4173',
    viewport: { width: 1440, height: 900 },
    locale: 'es-ES',
    // It would answer before the made-up GitHub does. `update.spec.ts` lets it in.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    // The animated background is slow without a graphics card, and nothing here looks at it.
    launchOptions: { args: ['--disable-gpu', '--disable-3d-apis'] },
  },
  webServer: {
    command: 'npx vite preview --port 4173 --host localhost',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
