import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CASES } from '../../src/content/cases';
import { SHEETS } from '../../src/content/site';
import type { Profile } from '../../src/content/types';
import { renderCv, skills } from '../../src/render/cv';

const FULL = JSON.parse(readFileSync('tests/fixtures/profile.json', 'utf8')) as Profile;
const EMPTY = Object.fromEntries(Object.keys(FULL).map((k) => [k, null])) as unknown as Profile;

test('no skill without a case behind it', () => {
  const all = skills(CASES);
  expect(all.length).toBeGreaterThan(5);
  for (const { name, usedIn } of all) {
    expect(usedIn.length, name).toBeGreaterThan(0);
    for (const id of usedIn) expect(CASES.find((c) => c.id === id)?.madeWith).toContain(name);
  }
});

test('a skill used twice is listed once, with both cases', () => {
  const twice = skills(CASES).filter((s) => s.name === 'GitHub Actions');
  expect(twice).toEqual([{ name: 'GitHub Actions', usedIn: ['bot', 'equipo'] }]);
});

test('the CV has every piece of data and the three cases', () => {
  const cv = renderCv(FULL, CASES);
  const { repository, linkedin: _, ...shown } = FULL;
  for (const value of Object.values(shown)) expect(cv).toContain(value);
  expect(cv).toContain(repository!.replace('https://', ''));
  for (const c of CASES) {
    expect(cv).toContain(SHEETS[c.id].title);
    expect(cv).toContain(c.proof);
  }
});

test('what nobody has filled in shows as a gap, and optional links do not', () => {
  const cv = renderCv(EMPTY, CASES);
  expect(cv.match(/\[falta: /g)).toHaveLength(6);
  expect(cv).not.toMatch(/linkedin|github\.com|null/i);
});

test('on paper there is the address of the page, once it is known', () => {
  expect(renderCv(FULL, CASES, 'https://example.org/p/')).toContain('example.org/p');
  expect(renderCv(FULL, CASES)).not.toContain('Portfolio:');
});
