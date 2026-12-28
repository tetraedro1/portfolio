import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWS = 'inicio piezas tique taller pantalla bot equipo hoja cajon'.split(' ');

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const view of VIEWS)
  test(`no accessibility violations in «${view}»`, async ({ page }) => {
    await page.goto(`/#${view}`);
    await expect(page.locator(`#${view}`)).toBeVisible();
    for (const summary of await page.locator(`#${view} summary`).all()) await summary.click();
    // the recorded tool is a page of its own, with its own test
    const { violations } = await new AxeBuilder({ page }).exclude('#tool').analyze();
    const found = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);
    expect(found).toEqual([]);
  });

test('no accessibility violations in the recorded tool', async ({ page }) => {
  await page.goto('/tool/3.html');
  // what the AI wrote is not touched up: its title is outside <main>, a matter of good practice
  const { violations } = await new AxeBuilder({ page }).disableRules('region').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test('no accessibility violations in the toys or in the contact dialog', async ({ page }) => {
  await page.goto('/#cajon');
  for (const toy of ['Por dentro', 'Terminal', 'Memoria']) {
    await page.getByRole('tab', { name: toy }).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${toy}: ${v.id}`)).toEqual([]);
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Escribirme' }).click();
  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test('nothing is wider than the screen, and everything can be pressed with a finger', async ({
  page,
}) => {
  for (const view of VIEWS) {
    await page.goto(`/#${view}`);
    await expect(page.locator(`#${view}`)).toBeVisible();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide, view).toBeLessThanOrEqual(0);
    const small = await page
      .locator(`#${view} button:visible, #${view} .btn:visible, header a:visible`)
      .evaluateAll((all) =>
        all
          .filter((e) => e.getBoundingClientRect().height < 43.5)
          .map((e) => e.textContent || e.id),
      );
    expect(small, view).toEqual([]);
  }
});

test('the page asks nothing from other domains and nothing is missing', async ({ page }) => {
  const outside: string[] = [];
  const failed: string[] = [];
  page.on('request', (r) => {
    if (!/^(http:\/\/localhost:4173\/|data:|blob:)/.test(r.url())) outside.push(r.url());
  });
  page.on('response', (r) => r.status() >= 400 && failed.push(r.url()));
  page.on('console', (m) => m.type() === 'error' && failed.push(m.text()));
  for (const view of VIEWS) {
    await page.goto(`/#${view}`);
    await expect(page.locator(`#${view}`)).toBeVisible();
  }
  expect(outside).toEqual([]);
  expect(failed).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
});

test('the red and blue columns are told apart without colour', async ({ page }) => {
  for (const view of ['pantalla', 'bot', 'equipo']) {
    await page.goto(`/#${view}`);
    const open = page.locator(`#${view}`);
    await expect(open.getByRole('heading', { name: 'Lo hizo la IA' })).toBeVisible();
    await expect(open.getByRole('heading', { name: 'Lo decidí yo' })).toBeVisible();
  }
});
