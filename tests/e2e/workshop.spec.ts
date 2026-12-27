import { expect, test, type FrameLocator } from '@playwright/test';

const cents = (text: string) =>
  [...text.matchAll(/(\d[\d.]*),(\d\d)/g)].map((m) => Number(m[1].replace(/\./g, '') + m[2]));

test('the page says it is a recording, when it was made and that the requests are examples', async ({
  page,
}) => {
  await page.goto('/#taller');
  const note = page.locator('#recording-note');
  await expect(note).toContainText(/Grabado el \d+ de \w+ de 20\d\d con Claude/);
  await expect(note).toContainText('peticiones son de ejemplo');
});

test('it is replayed, and skipping leaves the finished tool working', async ({ page }) => {
  await page.goto('/#taller');
  await page.getByRole('button', { name: 'Ver cómo se hizo' }).click();
  const code = page.locator('#code');
  await expect(code).toBeVisible();
  await expect(code).toContainText('<!DOCTYPE html>');
  await expect(page.locator('#requests [aria-current]')).toContainText('repartir los gastos');
  await page.getByRole('button', { name: 'Saltar al final' }).click();
  await expect(code).toBeHidden();
  const tool = page.frameLocator('#tool');
  await expect(tool.getByText(/paga .* a /).first()).toBeVisible();
});

test('leaving in the middle of the replay stops it', async ({ page }) => {
  await page.goto('/#taller');
  await page.getByRole('button', { name: 'Ver cómo se hizo' }).click();
  await page.evaluate(() => (location.hash = 'bot'));
  await page.evaluate(() => (location.hash = 'taller'));
  await expect(page.locator('#code')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Ver cómo se hizo' })).toBeVisible();
});

test('the finished tool does not lose a single cent', async ({ page }) => {
  await page.goto('/#taller');
  const tool = page.frameLocator('#tool');
  const settled = async (frame: FrameLocator) => {
    const lines = await frame.locator('#balances li').allTextContents();
    const total = (word: string) =>
      lines.filter((l) => l.includes(word)).reduce((sum, l) => sum + cents(l)[0], 0);
    expect(total('recibe')).toBeGreaterThan(0);
    expect(total('recibe')).toBe(total('debe'));
  };
  await settled(tool);
  await tool.getByLabel('Concepto').fill('Entradas');
  await tool.getByLabel('Importe en euros').fill('100,01');
  await tool.getByRole('checkbox', { name: 'Lucía' }).uncheck();
  await tool.getByRole('button', { name: 'Añadir gasto' }).click();
  await expect(tool.getByText(/Entradas: 100,01/)).toBeVisible();
  await settled(tool);
});

test('what is typed in the tool is never run', async ({ page }) => {
  await page.goto('/#taller');
  const tool = page.frameLocator('#tool');
  await tool.getByLabel('Concepto').fill('<img src=x onerror=alert(1)>');
  await tool.getByLabel('Importe en euros').fill('10');
  await tool.getByRole('button', { name: 'Añadir gasto' }).click();
  await expect(tool.getByText(/<img src=x/)).toBeVisible();
  await expect(tool.locator('img')).toHaveCount(0);
});
