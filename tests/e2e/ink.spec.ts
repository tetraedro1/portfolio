import { expect, test, type Page } from '@playwright/test';
import { drawn, inkOn, inkStates } from './ink';

const nameInk = async (page: Page) => {
  const box = (await page.locator('#name').boundingBox())!;
  return inkOn(page, box);
};

test('the ink is painted', async ({ page }) => {
  await page.goto('/');
  await drawn(page);
  expect((await nameInk(page)).blue).toBeGreaterThan(800);
});

test('without WebGL2 it draws on a flat canvas', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: never[]) {
      return (args[0] as string) === 'webgl2' ? null : Reflect.apply(real, this, args);
    } as typeof real;
  });
  await page.goto('/');
  await drawn(page);
  expect((await nameInk(page)).blue).toBeGreaterThan(800);
});

for (const [motion, steps] of [
  ['reduce', ['done']],
  ['no-preference', ['drawing', 'done']],
] as const)
  test(`with motion «${motion}» the ink goes through: ${steps.join(', ')}`, async ({ page }) => {
    const states = await inkStates(page);
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto('/');
    await drawn(page);
    expect(await states()).toEqual(steps);
    expect((await nameInk(page)).blue).toBeGreaterThan(800);
  });

test('losing and restoring the graphics card keeps the drawing', async ({ page }) => {
  await page.goto('/');
  await drawn(page);
  await page.evaluate(async () => {
    const gl = document.querySelector<HTMLCanvasElement>('#ink')!.getContext('webgl2')!;
    const card = gl.getExtension('WEBGL_lose_context')!;
    card.loseContext();
    await new Promise((r) => setTimeout(r, 100));
    card.restoreContext();
    await new Promise((r) => setTimeout(r, 300));
  });
  expect((await nameInk(page)).blue).toBeGreaterThan(800);
});
