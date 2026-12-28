import { expect, test, type Page } from '@playwright/test';
import { drawn } from './ink';

/** The page as it is without JavaScript: everything can be read and the links go to their place. */
async function expectReadable(page: Page) {
  await expect(page.locator('html')).not.toHaveClass(/js/);
  await expect(page.locator('#fix ins')).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('#wrong')).toHaveCSS('text-decoration-line', 'line-through');
  await page.getByRole('link', { name: 'Mi CV en una hoja' }).click();
  await expect(page.locator('#hoja h2')).toBeInViewport();
}

test('if the script does not arrive the page can be read', async ({ page }) => {
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto('/');
  await expectReadable(page);
});

test('if the browser is too old for the script the page can be read', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(Array.prototype, 'toReversed'));
  await page.goto('/');
  await expectReadable(page);
});

test('if the graphics card goes away for good, what was handwritten is read as text', async ({
  page,
}) => {
  await page.goto('/#bot');
  await drawn(page);
  const note = page.locator('#bot .hand');
  await expect(note).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('#ink')!.getContext('webgl2')!;
    Object.assign(window, { card: gl.getExtension('WEBGL_lose_context')! });
    (window as unknown as { card: WEBGL_lose_context }).card.loseContext();
  });
  await expect(note).toHaveCSS('color', 'rgb(200, 33, 31)');
  await page.evaluate(() =>
    (window as unknown as { card: WEBGL_lose_context }).card.restoreContext(),
  );
  await expect(note).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
});
