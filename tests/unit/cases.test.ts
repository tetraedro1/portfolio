import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CASES } from '../../src/content/cases';
import { missing, wrong } from '../../src/content/missing';
import type { Profile } from '../../src/content/types';
import { esc } from '../../src/render/html';
import { renderPage } from '../../src/render/page';

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Profile;
const FULL = read('tests/fixtures/profile.json');
const EMPTY = Object.fromEntries(Object.keys(FULL).map((k) => [k, null])) as unknown as Profile;

test('every case tells the failure, both columns and where the code is', () => {
  expect(CASES.map((c) => c.id)).toEqual(['pantalla', 'bot', 'equipo']);
  for (const c of CASES) {
    expect(c.failure.length, c.id).toBeGreaterThan(40);
    expect(c.ai.length, c.id).toBeGreaterThan(0);
    expect(c.me.length, c.id).toBeGreaterThan(0);
    expect(c.links.length > 0 || Boolean(c.whyPrivate), c.id).toBe(true);
  }
});

test('every case is on the page, whole', () => {
  // the proof is in bold, so its tags are taken out before comparing
  const page = renderPage(FULL).replace(/<\/?b\b[^>]*>/g, '');
  for (const c of CASES)
    for (const text of [c.problem, ...c.decisions, c.failure, c.result, ...c.ai, ...c.me])
      expect(page).toContain(esc(text));
});

/** Names that must not be on the page. Not even here: they are in a file that is not in Git. */
const PRIVATE = 'tests/private-words.local';

test.skipIf(!existsSync(PRIVATE))('private matters stay out of the page', () => {
  const words = readFileSync(PRIVATE, 'utf8').split(/\s+/).filter(Boolean);
  expect(words.length).toBeGreaterThan(3);
  const page = `${renderPage(FULL)}${renderPage(EMPTY)}`.toLowerCase();
  for (const word of words) expect(page).not.toContain(word);
});

test('the page does not talk about earnings', () =>
  expect(renderPage(FULL)).not.toMatch(/gananci|rentabilidad/i));

test('text is escaped', () => {
  expect(esc(`<b>"&'`)).toBe('&lt;b&gt;&quot;&amp;&#39;');
  expect(renderPage({ ...FULL, fullName: '<script>x</script>' })).not.toContain('<script>x');
});

test('missing personal data is listed, and the optional links are not', () => {
  expect(missing({ ...FULL, email: null, linkedin: null, repository: null })).toEqual(['correo']);
  expect(missing(FULL)).toEqual([]);
  expect(missing({ ...FULL, place: '  ' })).toEqual(['lugar']);
});

test('gaps are visible, never invented', () => {
  expect(renderPage(EMPTY)).toContain('[falta: correo]');
  expect(renderPage(FULL)).not.toContain('[falta');
});

test('an address of the wrong kind is refused before it breaks a link', () => {
  expect(wrong(FULL)).toEqual([]);
  expect(wrong(EMPTY)).toEqual([]);
  const profilePage = { ...FULL, repository: 'https://github.com/ejemplo' };
  expect(wrong(profilePage)).toEqual([expect.stringContaining('repository')]);
  expect(wrong({ ...FULL, repository: 'https://github.com/a/b/tree/main' })).toHaveLength(1);
  expect(wrong({ ...FULL, email: 'sin arroba', linkedin: 'javascript:alert(1)' })).toHaveLength(2);
});
