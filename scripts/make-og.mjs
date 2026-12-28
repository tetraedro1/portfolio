// Takes the picture that is shown when somebody shares the link: public/og.png.
// Usage: npx vite build && node scripts/make-og.mjs
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4199, strictPort: true } });
const browser = await chromium.launch();
const page = await browser.newPage({
  // 1200 × 630 pixels, seen from a little further away
  viewport: { width: 1524, height: 800 },
  deviceScaleFactor: 1200 / 1524,
  reducedMotion: 'reduce',
});
await page.goto('http://localhost:4199/');
await page.locator('#ink[data-state="done"]').waitFor();
await page.screenshot({ path: 'public/og.png' });
await browser.close();
await server.close();
