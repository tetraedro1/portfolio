import { expect, test, type Page } from '@playwright/test';
import { drawn } from './ink';
import { printed } from './pdf';

const A4 = [595, 842];

async function expectCv(page: Page) {
  const { pages, size, text, free } = await printed(page);
  expect(pages).toBe(1);
  expect(size).toEqual(A4);
  expect(text).toContain('Nombre Apellido Ficticio');
  expect(text).toContain('prueba@example.com');
  expect(text).toContain('Seis personas y un hospital');
  expect(text).not.toContain('Inicio');
  // real data can be longer than the invented one
  expect(free).toBeGreaterThan(90);
}

for (const sheet of ['', '#bot', '#taller', '#hoja'])
  test(`printing from «${sheet || 'the home page'}» gives one A4 page with the CV`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${sheet}`);
    await drawn(page);
    await expectCv(page);
  });

test('printing while the line is moving gives the same page', async ({ page }) => {
  await page.goto('/');
  await drawn(page);
  await page.evaluate(() => (location.hash = 'bot'));
  await page.locator('#ink[data-state="drawing"]').waitFor();
  await expectCv(page);
});

test('the button prints, and the file is named after the person', async ({ page }) => {
  await page.goto('/#hoja');
  await page.evaluate(() => {
    window.print = () => {
      dispatchEvent(new Event('beforeprint'));
      document.body.dataset.printed = document.title;
      dispatchEvent(new Event('afterprint'));
    };
  });
  const title = await page.title();
  await page.getByRole('button', { name: 'Imprimir o guardar en PDF' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'CV Nombre Apellido Ficticio');
  expect(await page.title()).toBe(title);
});
