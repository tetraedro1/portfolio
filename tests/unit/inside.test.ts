import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { INSIDE } from '../../src/content/inside';
import { region, renderInside } from '../../src/render/inside';
import { esc } from '../../src/render/html';

const source = (file: string) => readFileSync(file, 'utf8');

test('every job can be looked into', () =>
  expect(Object.keys(INSIDE).sort()).toEqual(['piezas', 'taller', 'tique']));

test('the code shown is the code that runs', () => {
  for (const inside of Object.values(INSIDE)) {
    const shown = region(source(inside.file), inside.region);
    const lines = shown.split('\n');
    expect(lines.length, inside.file).toBeGreaterThan(4);
    expect(lines.length, inside.file).toBeLessThanOrEqual(30);
    expect(shown).not.toContain('#region');
    expect(renderInside(inside, null)).toContain(esc(lines[0]));
  }
});

test('the shown code loses its common indentation', () => {
  const file = 'a\n  // #region x\n  if (a) {\n    b();\n  }\n  // #endregion x\n';
  expect(region(file, 'x')).toBe('if (a) {\n  b();\n}');
});

test('a region that does not exist breaks the build', () =>
  expect(() => region('nothing here', 'x')).toThrow(/x/));

test('it links to the file only when there is a public repository', () => {
  const url = 'https://github.com/ejemplo/portfolio';
  expect(renderInside(INSIDE.piezas, url)).toContain(`${url}/blob/main/${INSIDE.piezas.file}`);
  expect(renderInside(INSIDE.piezas, null)).not.toContain('href');
});
