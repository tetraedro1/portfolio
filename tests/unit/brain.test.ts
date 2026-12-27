import { expect, test } from 'vitest';
import { Brain, INPUTS } from '../../src/jobs/parts/brain';

/** Repeatable randomness, so a test never fails by bad luck. */
function dice(seed = 3) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const picture = (random: () => number) => Float32Array.from({ length: INPUTS }, random);
const loss = (brain: Brain, x: Float32Array, label: 0 | 1) => {
  const { good, bad } = brain.think(x);
  return -Math.log(label ? bad : good);
};

test('it has the size the page says', () =>
  expect(new Brain().size).toBe(196 * 14 + 14 + 14 * 2 + 2));

test('its two answers add up to one', () => {
  const random = dice();
  const { good, bad } = new Brain(random).think(picture(random));
  expect(good + bad).toBeCloseTo(1, 6);
});

test('learning an example makes it surer of that example', () => {
  const random = dice();
  const brain = new Brain(random);
  const x = picture(random);
  const before = loss(brain, x, 1);
  for (let i = 0; i < 50; i++) brain.learn(x, 1);
  expect(loss(brain, x, 1)).toBeLessThan(before);
  expect(brain.steps).toBe(50);
});

test('what it learns matches the slope measured by hand', () => {
  const random = dice();
  const x = picture(random);
  const nudge = 0.01;
  // what one lesson changes, divided by the learning rate, has to be the gradient
  for (const layer of ['toHidden', 'toOutput'] as const)
    for (let k = 0; k < 10; k++) {
      const brain = new Brain(dice(11));
      const i = Math.floor(random() * brain[layer].length);
      const original = brain[layer][i];
      brain[layer][i] = original + nudge;
      const above = loss(brain, x, 0);
      brain[layer][i] = original - nudge;
      const below = loss(brain, x, 0);
      brain[layer][i] = original;
      brain.learn(x, 0);
      const learnt = (original - brain[layer][i]) / Brain.RATE;
      expect(learnt).toBeCloseTo((above - below) / (2 * nudge), 2);
    }
});

test('it tells apart two kinds of picture it has never seen', () => {
  const random = dice();
  const brain = new Brain(random);
  // bright at the top, or bright at the bottom
  const example = (label: 0 | 1) =>
    Float32Array.from(
      { length: INPUTS },
      (_, i) => (i < INPUTS / 2 === Boolean(label) ? 0.7 : 0) + random() * 0.3,
    );
  for (let i = 0; i < 400; i++) brain.learn(example((i % 2) as 0 | 1), (i % 2) as 0 | 1);
  let hits = 0;
  for (let i = 0; i < 100; i++)
    if (brain.think(example((i % 2) as 0 | 1)).bad > 0.5 === Boolean(i % 2)) hits++;
  expect(hits).toBeGreaterThan(95);
});
