import { expect, test } from '@playwright/test';
import { inkWidth } from '../../src/ink/route';
import { drawn, inkOn } from './ink';

test('finding the misread amount makes the receipt add up, in red', async ({ page }) => {
  await page.goto('/#tique');
  const wrong = page.getByRole('textbox', { name: 'Importe de Tornillos' });
  await expect(wrong).toHaveValue('9,20');
  await expect(page.locator('#sum-check')).toContainText('No cuadra: sobran 5,00 €');
  await wrong.fill('4,20');
  await expect(page.locator('#sum-check')).toContainText('Cuadra');
  await expect(page.locator('#sum-check')).not.toContainText('No cuadra');
  await expect(wrong).toHaveCSS('color', 'rgb(200, 33, 31)');
  await wrong.fill('9,20');
  await expect(wrong).toHaveCSS('color', 'rgb(23, 51, 158)');
});

test('the verdict is written by the red pen', async ({ page }) => {
  await page.goto('/#tique');
  const verdict = page.locator('#sum-check .hand');
  await verdict.scrollIntoViewIfNeeded();
  await drawn(page);
  expect((await inkOn(page, (await verdict.boundingBox())!)).red).toBeGreaterThan(60);
});

test('whatever is typed, no amount turns into NaN', async ({ page }) => {
  await page.goto('/#tique');
  const amount = page.getByRole('textbox', { name: 'Importe de Taladro' });
  for (const text of ['abc', '', '-', ',,,', '1.2.3', '9'.repeat(30)]) {
    await amount.fill(text);
    await amount.blur();
    await expect(page.locator('#sum-check')).not.toContainText(/NaN|Infinity|undefined/);
    await expect(page.locator('#sum')).toHaveText(/^-?[\d.]+,\d\d €$/);
    expect(await amount.inputValue()).not.toMatch(/NaN|Infinity/);
  }
});

test('the table can be taken to a spreadsheet', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#tique');
  await page.getByRole('button', { name: 'Copiar para Excel' }).click();
  await expect(page.getByRole('button', { name: 'Copiado' })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text.replaceAll('\r', '').split('\n')).toEqual([
    'Concepto\tImporte',
    'Taladro\t59,90',
    'Tornillos\t9,20',
    'Cinta aislante\t3,50',
  ]);
});

test('when it adds up there is a tick before the word', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#tique');
  await page.getByRole('textbox', { name: 'Importe de Tornillos' }).fill('4,20');
  const verdict = page.locator('#sum-check .hand');
  await expect(verdict).toHaveText('Cuadra');
  await verdict.scrollIntoViewIfNeeded();
  // the tick pushes the word to the right, past where it would end on its own
  const { x, y, height } = (await verdict.boundingBox())!;
  const clip = { x: x + inkWidth('Cuadra', 12) + 8, y, width: 20, height };
  await expect.poll(async () => (await inkOn(page, clip)).red).toBeGreaterThan(5);
});
