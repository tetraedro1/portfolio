import { expect, test, type Page } from '@playwright/test';
import { drawn, inkOn, inkStates } from './ink';

const open = (page: Page) => page.locator('.view:visible');
const NODES = ['piezas', 'tique', 'taller', 'pantalla', 'bot', 'equipo', 'hoja'];

test('the CV and the contact are visible without scrolling', async ({ page }) => {
  await page.goto('/');
  const height = page.viewportSize()!.height;
  for (const name of ['Mi CV en una hoja', 'Escribirme']) {
    const box = (await open(page).getByRole('link', { name, exact: true }).boundingBox())!;
    expect(box.y + box.height, name).toBeLessThanOrEqual(height);
  }
});

test('a direct link opens its sheet, a reload keeps it and back returns home', async ({ page }) => {
  await page.goto('/');
  await page.goto('/#bot');
  await expect(open(page)).toHaveAttribute('id', 'bot');
  await expect(page).toHaveTitle(/bot/i);
  await page.reload();
  await expect(open(page)).toHaveAttribute('id', 'bot');
  await expect(open(page)).toHaveCount(1);
  await page.goBack();
  await expect(open(page)).toHaveAttribute('id', 'inicio');
});

for (const hash of ['#nada', '#', '#v-bot', '#<b>', '#%E0%A4%A']) {
  test(`an unknown address (${hash}) opens the home page`, async ({ page }) => {
    await page.goto(`/${hash}`);
    await expect(open(page)).toHaveAttribute('id', 'inicio');
    await expect(page.locator('html')).toHaveClass(/ready/);
  });
}

test('the first real click on a node opens it, at the top', async ({ page }) => {
  await page.goto('/');
  await drawn(page);
  const node = page.locator('#net a[href="#equipo"]');
  await node.scrollIntoViewIfNeeded();
  const box = (await node.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 40);
  await expect(open(page)).toHaveAttribute('id', 'equipo');
  await expect(open(page).getByRole('heading', { level: 2 }).first()).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the keyboard reaches every node, opens it and comes back', async ({ page }) => {
  await page.goto('/');
  const reached = new Set<string>();
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press('Tab');
    const href = await page.evaluate(() => document.activeElement?.getAttribute('href') ?? '');
    if (await page.evaluate(() => Boolean(document.activeElement?.closest('#net'))))
      reached.add(href.slice(1));
  }
  expect([...reached].sort()).toEqual([...NODES].sort());
  await page.locator('#net a[href="#tique"]').focus();
  await page.keyboard.press('Enter');
  await expect(open(page)).toHaveAttribute('id', 'tique');
  await page.keyboard.press('Escape');
  await expect(open(page)).toHaveAttribute('id', 'inicio');
});

test('changing the size while it draws leaves the ink on the text', async ({ page }) => {
  const nameInk = async () => {
    await drawn(page);
    return inkOn(page, (await page.locator('#name').boundingBox())!);
  };
  const { width, height } = page.viewportSize()!;
  const other = width > 800 ? { width: 1000, height } : { width: height, height: width + 200 };
  await page.goto('/');
  await page.waitForTimeout(400);
  await page.setViewportSize(other);
  await page.waitForTimeout(200);
  const resized = await nameInk();
  await page.reload();
  const fresh = await nameInk();
  for (const side of ['left', 'right', 'top', 'bottom'] as const)
    expect(Math.abs(resized[side] - fresh[side]), side).toBeLessThanOrEqual(6);
});

test('nothing sticks out sideways', async ({ page }) => {
  await page.goto('/');
  for (const id of ['inicio', ...NODES, 'cajon']) {
    await page.evaluate((hash) => (location.hash = hash), id);
    await expect(open(page)).toHaveAttribute('id', id);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra, id).toBeLessThanOrEqual(0);
  }
});

test('the switch stops the animations and is remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quitar animaciones' }).click();
  const states = await inkStates(page);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Poner animaciones' })).toBeVisible();
  await drawn(page);
  expect(await states()).toEqual(['done']);
});
