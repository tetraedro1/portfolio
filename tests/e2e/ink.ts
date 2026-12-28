import type { Page } from '@playwright/test';

export interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Waits until the pen has finished drawing. */
export const drawn = (page: Page) =>
  page.locator('#ink[data-state="done"]').waitFor({ timeout: 30_000 });

/**
 * Writes down everything the canvas says of itself, «drawing» or «done», from the next load on.
 * How long it takes depends on the machine; what it goes through does not.
 */
export async function inkStates(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => {
      const state = document.getElementById('ink')?.dataset.state;
      if (state && state !== seen.at(-1)) seen.push(state);
    }).observe(document, { subtree: true, childList: true, attributeFilter: ['data-state'] });
  });
  return () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
}

/** Counts blue and red ink on the screen, and says where the blue one is. */
export async function inkOn(page: Page, clip?: Clip) {
  const png = (await page.screenshot({ clip, scale: 'css' })).toString('base64');
  const blank = await page.context().newPage();
  const found = await blank.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const x = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
    x.drawImage(image, 0, 0);
    const { data: px, width } = x.getImageData(0, 0, image.width, image.height);
    const out = { blue: 0, red: 0, left: Infinity, right: -1, top: Infinity, bottom: -1 };
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
      if (r > 170 && g < 110 && b < 110) out.red++;
      if (r < 110 && g < 120 && b > 120) {
        out.blue++;
        const at = i / 4;
        out.left = Math.min(out.left, at % width);
        out.right = Math.max(out.right, at % width);
        out.top = Math.min(out.top, Math.floor(at / width));
        out.bottom = Math.max(out.bottom, Math.floor(at / width));
      }
    }
    return out;
  }, png);
  await blank.close();
  return found;
}
