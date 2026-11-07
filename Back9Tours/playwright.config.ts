import { defineConfig, devices } from '@playwright/test';

// A dedicated port so tests never pick up `npm run dev` (4321) or the Calvin Cab (4400) and StAAT (4410) tests.
const port = 4420;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL,
  },
  webServer: {
    // Astro 7 backgrounds `preview` when it detects an AI agent, which Playwright reads as the server exiting.
    command: `npm run build && npx astro preview --ignore-lock --port ${port}`,
    env: { ASTRO_PREVIEW_BACKGROUND: '1' },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
