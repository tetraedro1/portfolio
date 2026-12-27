import { expect, test } from 'vitest';
import { Pace } from '../../src/ink/pace';

const run = (...frames: number[]) => {
  const pace = new Pace();
  frames.forEach((ms) => pace.tick(ms));
  return pace.struggling;
};

test('a normal computer is not struggling', () => expect(run(...Array(60).fill(16))).toBe(false));
test('one long pause is not a slow computer', () =>
  expect(run(16, 16, 900, 16, 16, 700, 16)).toBe(false));
test('many slow frames in a row are', () => expect(run(...Array(10).fill(110))).toBe(true));
test('once it is known to be slow it stays that way', () =>
  expect(run(...Array(10).fill(110), ...Array(30).fill(16))).toBe(true));
