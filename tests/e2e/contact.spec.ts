import { expect, test } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('the address can be copied without a mail program', async ({ page }) => {
  await page.goto('/');
  await page.locator('#inicio').getByRole('link', { name: 'Escribirme' }).click();
  const dialog = page.getByRole('dialog', { name: 'Escribirme' });
  await expect(dialog.getByRole('link', { name: 'prueba@example.com' })).toHaveAttribute(
    'href',
    'mailto:prueba@example.com',
  );
  await dialog.getByRole('button', { name: 'Copiar la dirección' }).click();
  await expect(dialog.getByRole('button', { name: 'Copiada' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('prueba@example.com');
});

test('the dialog opens from any sheet, closes with Escape and stays on the sheet', async ({
  page,
}) => {
  await page.goto('/#bot');
  const link = page.getByRole('navigation').getByRole('link', { name: 'Escribirme' });
  await link.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(link).toBeFocused();
  await expect(page).toHaveURL(/#bot$/);
  await link.click();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('going back closes the dialog', async ({ page }) => {
  await page.goto('/');
  await page.locator('#net a[href="#bot"]').click();
  await page.getByRole('navigation').getByRole('link', { name: 'Escribirme' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#inicio')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
});
