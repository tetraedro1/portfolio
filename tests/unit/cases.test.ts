import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CASES } from '../../src/content/cases';
import { missing } from '../../src/content/missing';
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

test('private matters stay out of the page', () => {
  const secret = /gananci|rentabilidad/i;
  expect(renderPage(FULL)).not.toMatch(secret);
  expect(renderPage(EMPTY)).not.toMatch(secret);
});

test('text is escaped', () => {
  expect(esc(`<b>"&'`)).toBe('&lt;b&gt;&quot;&amp;&#39;');
  expect(renderPage({ ...FULL, fullName: '<script>x</script>' })).not.toContain('<script>x');
});

test('missing personal data is listed, and the optional links are not', () => {
  expect(missing({ ...FULL, email: null, linkedin: null, github: null })).toEqual(['correo']);
  expect(missing(FULL)).toEqual([]);
  expect(missing({ ...FULL, place: '  ' })).toEqual(['lugar']);
});

test('gaps are visible, never invented', () => {
  expect(renderPage(EMPTY)).toContain('[falta: correo]');
  expect(renderPage(FULL)).not.toContain('[falta');
});
