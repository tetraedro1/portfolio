import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const CI = Boolean(process.env.CI);

// painting the ink without a graphics card is ten times slower
const GRAPHICS_CARD = {
  channel: 'chromium',
  launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist'] },
};

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: CI,
  workers: CI ? 2 : 6,
  timeout: CI ? 60_000 : 20_000,
  reporter: [['line']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    ...(CI ? {} : GRAPHICS_CARD),
  },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
    env: { PORTFOLIO_PROFILE: 'tests/fixtures/profile.json' },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'phone',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 360, height: 740 },
        deviceScaleFactor: 2,
      },
    },
  ],
});
