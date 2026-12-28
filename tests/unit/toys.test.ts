import { expect, test } from 'vitest';
import { movement, SEEN } from '../../src/toys/movement';
import { Song } from '../../src/toys/song';

const { width, height } = SEEN;
const frame = (paint: (x: number, y: number) => number) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++)
    data.fill(paint(i % width, Math.floor(i / width)), i * 4, i * 4 + 4);
  return data;
};

test('a still picture is not movement', () => {
  const before = new Float32Array(width * height);
  movement(
    frame(() => 120),
    before,
  );
  expect(
    movement(
      frame(() => 120),
      before,
    ),
  ).toBeNull();
});

test('a hand on the right of the picture is seen on the right', () => {
  const before = new Float32Array(width * height);
  movement(
    frame(() => 0),
    before,
  );
  const seen = movement(
    frame((x, y) => (x > width * 0.75 && y < height / 2 ? 200 : 0)),
    before,
  );
  expect(seen!.x).toBeGreaterThan(0.75);
  expect(seen!.y).toBeLessThan(0.5);
});

test('switching on the light is not a hand', () => {
  const before = new Float32Array(width * height);
  movement(
    frame(() => 0),
    before,
  );
  expect(
    movement(
      frame(() => 255),
      before,
    ),
  ).toBeNull();
});

test('the song grows by one when it is repeated whole', () => {
  const song = new Song(() => 0.5);
  expect(song.notes).toEqual([2]);
  expect(song.press(2)).toBe('round');
  expect(song.notes).toEqual([2, 2]);
  expect(song.press(2)).toBe('next');
  expect(song.press(1)).toBe('wrong');
  expect(song.rounds).toBe(1);
});
