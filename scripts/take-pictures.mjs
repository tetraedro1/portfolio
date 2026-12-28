// Takes the picture that is shown when somebody shares the link (public/og.png)
// and the ones in the README (docs/). Usage: npm run build && node scripts/take-pictures.mjs
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const PORT = 4199;
const server = await preview({
  configFile: false,
  base: './',
  preview: { port: PORT, strictPort: true },
});
const browser = await chromium.launch();

async function take(view, path, { width, height, scale = 1 }, prepare = async () => {}) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: 'reduce',
  });
  await page.goto(`http://localhost:${PORT}/#${view}`);
  await prepare(page);
  await page.locator('#ink[data-state="done"]').waitFor();
  await page.screenshot({ path });
  await page.close();
}

// 1200 × 630 pixels, seen from a little further away
const shared = { width: 1524, height: 800, scale: 1200 / 1524 };
await Promise.all([
  take('inicio', 'public/og.png', shared),
  take('piezas', 'docs/parts.png', { width: 1360, height: 860 }, async (page) => {
    await page.getByRole('button', { name: 'Marcar seis por mí' }).click();
    await page.waitForFunction(() => /ha separado/.test(document.body.innerText));
    await page.waitForTimeout(4000);
  }),
]);
await browser.close();
await server.close();
