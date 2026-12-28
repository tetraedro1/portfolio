import { expect, test, type Page } from '@playwright/test';
import { drawn, inkOn } from './ink';

const tracks = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map((t) => t.readyState),
  );

/** Keeps every camera track the page gets, to see how each one ends. */
const spy = (page: Page, delay = 0) =>
  page.addInitScript((wait) => {
    const kept: MediaStreamTrack[] = [];
    Object.assign(window, { tracks: kept });
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (options) => {
      const stream = await real(options);
      kept.push(...stream.getTracks());
      await new Promise((done) => setTimeout(done, wait));
      return stream;
    };
  }, delay);

test('the drawer is downloaded only when it is opened', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
  await page.goto('/');
  await drawn(page);
  const before = scripts.length;
  await page.getByRole('link', { name: 'Cajón de inventos' }).click();
  await expect(page.getByRole('tab', { name: 'La mano' })).toHaveAttribute('aria-selected', 'true');
  expect(scripts.length).toBeGreaterThan(before);
});

test('the arrow keys go from one toy to the next', async ({ page }) => {
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'La mano' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Por dentro' })).toBeFocused();
  await expect(page.getByRole('tabpanel')).toContainText('ristra de puntos');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'Memoria' })).toBeFocused();
});

test.describe('with a camera', () => {
  test.use({ permissions: ['camera'] });

  test('leaving the drawer turns the camera off', async ({ page }) => {
    await spy(page);
    await page.goto('/#cajon');
    await page.getByRole('button', { name: 'Encender la cámara' }).click();
    await expect(page.getByRole('button', { name: 'Apagar la cámara' })).toBeVisible();
    await expect(page.locator('#hand-note')).toHaveText('Agita la mano delante de la cámara.');
    expect(await tracks(page)).toEqual(['live']);
    await page.getByRole('navigation').getByRole('link', { name: 'Inicio' }).click();
    await expect.poll(() => tracks(page)).toEqual(['ended']);
  });

  test('changing toy turns the camera off', async ({ page }) => {
    await spy(page);
    await page.goto('/#cajon');
    await page.getByRole('button', { name: 'Encender la cámara' }).click();
    await expect(page.getByRole('button', { name: 'Apagar la cámara' })).toBeVisible();
    await page.getByRole('tab', { name: 'Terminal' }).click();
    await expect.poll(() => tracks(page)).toEqual(['ended']);
  });

  test('a camera that arrives after leaving is not left on', async ({ page }) => {
    await spy(page, 700);
    await page.goto('/#cajon');
    await page.getByRole('button', { name: 'Encender la cámara' }).click();
    await page.getByRole('tab', { name: 'Terminal' }).click();
    await expect.poll(() => tracks(page)).toEqual(['ended']);
  });
});

test('refusing the camera explains it and the mouse still works', async ({ page }) => {
  await page.goto('/#cajon');
  await page.getByRole('button', { name: 'Encender la cámara' }).click();
  await expect(page.locator('#hand-note')).toContainText('No me has dado permiso');
  await expect(page.getByRole('button', { name: 'Encender la cámara' })).toBeVisible();
  await drawn(page);
  const art = page.locator('#toy-art');
  await art.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await art.boundingBox())!;
  const before = await art.screenshot();
  await page.mouse.move(x + 10, y + height / 2);
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 4 });
  expect(before.equals(await art.screenshot())).toBe(false);
});

test('the terminal writes by hand and opens sheets', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'Terminal' }).click();
  const line = page.getByRole('textbox', { name: 'Orden' });
  await line.fill('escribe hola');
  await line.press('Enter');
  await expect(page.getByRole('log')).toContainText('Mira la hoja.');
  await expect
    .poll(async () => (await inkOn(page, (await page.locator('#toy-art').boundingBox())!)).blue)
    .toBeGreaterThan(200);
  await line.fill('<img src=x>');
  await line.press('Enter');
  await expect(page.getByRole('log')).toContainText('No conozco «<img»');
  await line.press('ArrowUp');
  await expect(line).toHaveValue('<img src=x>');
  await line.fill('ir bot');
  await line.press('Enter');
  await expect(page).toHaveURL(/#bot$/);
});

test('the points under the ink can be seen, and leaving puts the ink back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'Por dentro' }).click();
  await expect(page.locator('#stats')).toContainText(/Puntos que se mueven\s*(9\.000|13\.000)/);
  const area = () => page.locator('#toy-art').screenshot();
  const inked = await area();
  await page.getByRole('button', { name: 'Ver los puntos' }).click();
  await expect.poll(async () => inked.equals(await area())).toBe(false);
  await expect(page.getByRole('button', { name: 'Ver la tinta' })).toBeVisible();
  await page.getByRole('tab', { name: 'La mano' }).click();
  await page.getByRole('tab', { name: 'Por dentro' }).click();
  await expect(page.getByRole('button', { name: 'Ver los puntos' })).toBeVisible();
});

test('the memory game listens, grows and ends', async ({ page }) => {
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'Memoria' }).click();
  // a key is lit for less time than a slow machine needs to answer, so the page takes note
  await page.evaluate(() => {
    const keys = document.getElementById('keys')!;
    new MutationObserver(() => {
      const on = keys.querySelector('.on');
      if (on && !keys.dataset.lit) keys.dataset.lit = on.getAttribute('aria-label')!;
    }).observe(keys, { subtree: true, attributeFilter: ['class'] });
  });
  await page.getByRole('button', { name: 'Jugar' }).click();
  const note = page.locator('#song-note');
  await expect(note).toHaveText('Ronda 1. Te toca.');
  const first = (await page.locator('#keys').getAttribute('data-lit'))!;
  await page.getByRole('button', { name: first, exact: true }).click();
  await expect(note).toHaveText('Ronda 2. Te toca.');
  const wrong = first === 'Pan' ? 'Flor' : 'Pan';
  await page.getByRole('button', { name: wrong, exact: true }).click();
  await expect(note).toContainText('Esa no era. Has aguantado 1 ronda. Tu récord: 1.');
  await expect(page.getByRole('button', { name: 'Jugar' })).toBeVisible();
});

test('an order to go somewhere does not drag back whoever has already left', async ({ page }) => {
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'Terminal' }).click();
  await page.getByRole('textbox', { name: 'Orden' }).fill('ir bot');
  await page.keyboard.press('Enter');
  await page.evaluate(() => (location.hash = 'equipo'));
  await page.waitForTimeout(900);
  await expect(page).toHaveURL(/#equipo$/);
});

test('starting the memory game leaves the keyboard on the keys', async ({ page }) => {
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'Memoria' }).click();
  await page.getByRole('button', { name: 'Jugar' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Pan' })).toBeFocused();
});

test('the sound stops when the tab is not looked at', async ({ page }) => {
  await page.addInitScript(() => {
    const Real = AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        Object.assign(window, { audio: this });
      }
    };
  });
  await page.goto('/#cajon');
  await page.getByRole('tab', { name: 'Por dentro' }).click();
  await page.getByRole('button', { name: 'Oír el bolígrafo' }).click();
  const state = () =>
    page.evaluate(() => (window as unknown as { audio: AudioContext }).audio.state);
  await expect.poll(state).toBe('running');
  const look = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await look(true);
  await expect.poll(state).toBe('suspended');
  await look(false);
  await expect.poll(state).toBe('running');
});
