import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('without JavaScript every case and the CV can be read', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Álvaro', level: 1, exact: true })).toBeVisible();
  await expect(page.getByText('devuelve una imagen antigua, sin avisar')).toBeVisible();
  await expect(page.getByText('restaba dos veces las comisiones')).toBeVisible();
  await expect(page.getByText('módulos ya cerrados')).toBeVisible();
  await expect(page.locator('#hoja')).toBeVisible();
});

test('without JavaScript the links go to their place', async ({ page }) => {
  await page.goto('/');
  await page.locator('#net a[href="#equipo"]').click();
  await expect(page.locator('#equipo h2')).toBeInViewport();
});

test('without JavaScript the receipt still says whether it adds up', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#sum-check')).toContainText('Las líneas suman 72,60 €');
  await expect(page.locator('#sum-check')).toContainText('No cuadra: sobran 5,00 €');
  for (const job of ['piezas', 'tique', 'taller'])
    await expect(page.locator(`#${job}`)).toContainText('necesita JavaScript');
});
