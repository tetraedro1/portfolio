import { expect, test } from '@playwright/test';

test('three good and three bad marks sort most of the tray', async ({ page }) => {
  await page.goto('/#piezas');
  await page.getByRole('button', { name: 'Marcar seis por mí' }).click();
  const score = page.locator('#score');
  await expect(score).toContainText('Con 6 marcas tuyas ha separado las otras 6');
  await expect
    .poll(async () => Number(/acierta en (\d)/.exec((await score.textContent())!)?.[1]), {
      timeout: 15000,
    })
    .toBeGreaterThanOrEqual(4);
});

test('with one kind of mark it asks for the other', async ({ page }) => {
  await page.goto('/#piezas');
  const first = page.locator('#tray button').first();
  await first.click();
  await expect(page.locator('#score')).toHaveText('Ahora marca una mala.');
  await expect(first).toHaveAccessibleName('Pieza 1: la has marcado como buena');
  await first.click();
  await expect(page.locator('#score')).toHaveText('Ahora marca una buena.');
  await first.click();
  await expect(page.locator('#score')).toHaveText('Marca al menos una buena y una mala.');
});

test('it forgets everything when asked', async ({ page }) => {
  await page.goto('/#piezas');
  await page.getByRole('button', { name: 'Marcar seis por mí' }).click();
  await expect(page.locator('#wires-note')).toContainText('veces');
  await page.getByRole('button', { name: 'Que lo olvide todo' }).click();
  await expect(page.locator('#wires-note')).toHaveText('Esta red es de verdad y aún no sabe nada.');
});
