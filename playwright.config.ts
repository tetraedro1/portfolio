import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const CI = Boolean(process.env.CI);

// A sandboxed frame runs in its own process, and Chromium's phone emulation forgets to scale it
const ARGS = [
  '--disable-features=IsolateSandboxedIframes',
  // a green picture with a moving ball instead of the real camera
  '--use-fake-device-for-media-stream',
];

// painting the ink without a graphics card is ten times slower
const BROWSER = CI
  ? { launchOptions: { args: ARGS } }
  : {
      channel: 'chromium',
      launchOptions: { args: [...ARGS, '--enable-gpu', '--ignore-gpu-blocklist'] },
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
    ...BROWSER,
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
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
