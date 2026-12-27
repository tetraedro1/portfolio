import { expect, test } from 'vitest';
import { ALPHABET } from '../../src/ink/alphabet';
import { DRAWINGS, NAME } from '../../src/ink/drawings';
import { inkLines, inkWidth, Route } from '../../src/ink/route';

test('the same seed draws the same line', () => {
  const draw = (seed: number) => new Route(seed).art('tique', 50, 50, 100).x;
  expect(draw(7)).toEqual(draw(7));
  expect(draw(7)).not.toEqual(draw(8));
});

test('a lifted pen leaves no ink on the way', () => {
  const r = new Route()
    .stroke([
      [0, 0],
      [10, 0],
    ])
    .stroke(
      [
        [90, 0],
        [99, 0],
      ],
      { lift: true },
    );
  expect(r.x.at(-1)).toBeCloseTo(99);
  expect(r.x.some((x, i) => x > 11 && x < 89 && r.w[i] > 0)).toBe(false);
});

test('without lifting it, the line swings over to the next stroke', () => {
  const r = new Route()
    .stroke([
      [0, 0],
      [10, 0],
    ])
    .stroke([
      [90, 0],
      [99, 0],
    ]);
  expect(r.x.some((x, i) => x > 30 && x < 70 && r.w[i] > 0)).toBe(true);
});

test('every character used in the page can be handwritten', () => {
  for (const ch of 'abcdefghijklmnñopqrstuvwxyzáéíóúüÁÉÍÓÚÑ¿?¡!.,:;«»()-+/€%0123456789')
    expect(ALPHABET[ch], ch).toBeDefined();
});

test('no drawing leaves its 100 × 100 box', () => {
  for (const [name, strokes] of Object.entries(DRAWINGS))
    for (const [x, y] of strokes.flat()) {
      expect(Math.min(x, y), name).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y), name).toBeLessThanOrEqual(100);
    }
});

test('the name is one single stroke', () => expect(NAME).toHaveLength(1));

test('long text wraps, fits and keeps every word', () => {
  const text = 'Se va a equivocar. Lo importante es quién lo ve antes.';
  const lines = inkLines(text, 11, 180);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.join(' ')).toBe(text);
  for (const line of lines) expect(inkWidth(line, 11)).toBeLessThanOrEqual(180);
});

test('a marked part remembers where it starts and ends', () => {
  const r = new Route().art('bot', 50, 50, 100);
  const before = r.x.length;
  r.mark('hoja', () => r.art('hoja', 200, 50, 100));
  expect(r.parts.hoja).toEqual([before, r.x.length]);
});
