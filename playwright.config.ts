import { defineConfig } from '@playwright/test';

/**
 * UI tests run the front end in a normal browser (the same React code the desktop app uses,
 * with sample data in localStorage instead of a pages folder).
 * Uses the Google Chrome already installed on this Mac, so no extra browser download.
 *   npm run test:ui
 */
export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:1420',
    channel: 'chrome',
    viewport: { width: 1280, height: 820 },
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:1420',
    reuseExistingServer: true,      // works alongside a running `npm run tauri dev`
    timeout: 60_000,
  },
});
