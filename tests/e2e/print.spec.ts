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

for (const sheet of ['bot', 'hoja'])
  test(`printing while «${sheet}» is still appearing gives the same page`, async ({ page }) => {
    await page.goto('/');
    await drawn(page);
    await page.evaluate((id) => (location.hash = id), sheet);
    await page.locator('#ink[data-state="drawing"]').waitFor();
    await expectCv(page);
  });

test('a program reads the CV in order: who, how to reach them, and then the rest', async ({
  page,
}) => {
  await page.goto('/#hoja');
  const { text } = await printed(page);
  const order = [
    'Nombre Apellido Ficticio',
    'Primer puesto como programador',
    'prueba@example.com',
    'Programo con IA para hacerlo bien',
    'Lo que he hecho',
    'Estudios',
    'Idiomas',
  ];
  const at = order.map((piece) => text.replace(/\s+/g, ' ').indexOf(piece));
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at[0]).toBe(0);
});

test('a long job title does not run under the signature', async ({ page }) => {
  await page.goto('/#hoja');
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 680, height: 1000 });
  const apart = await page.evaluate(() => {
    const role = document.querySelector('.cv .big')!;
    role.textContent = 'Primer puesto como programador, en prácticas o en plantilla '.repeat(3);
    const text = document.createRange();
    text.selectNodeContents(role);
    const sign = document.querySelector('.cv .sign')!.getBoundingClientRect();
    return [...text.getClientRects()].every((r) => r.right <= sign.left || r.top >= sign.bottom);
  });
  expect(apart).toBe(true);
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
