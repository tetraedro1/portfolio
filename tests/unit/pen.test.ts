import { expect, test } from 'vitest';
import { measure, slice } from '../../src/ink/measure';
import { RED, Route } from '../../src/ink/route';

const across = () =>
  new Route().stroke([
    [0, 0],
    [100, 0],
  ]);

test('a line is as long as the ink it uses', () =>
  expect(measure(across()).length).toBeCloseTo(100, 0));

test('air costs less than ink, so the pen crosses gaps fast', () => {
  const air = new Route().add(0, 0, 0).add(100, 0, 0);
  expect(measure(air).length).toBeLessThan(measure(across()).length / 3);
});

test('it knows where the red corrections begin', () => {
  const route = across();
  route.marks = route.x.length;
  route.pen(2, RED).stroke(
    [
      [0, 50],
      [100, 50],
    ],
    { lift: true },
  );
  const line = measure(route);
  expect(line.marksAt).toBeGreaterThan(99);
  expect(line.marksAt).toBeLessThan(line.length - 99);
});

test('a slice keeps only the stretch that is on the paper', () => {
  const part = slice(measure(across()), 40, 60);
  expect(Math.min(...part.x)).toBeGreaterThan(35);
  expect(Math.max(...part.x)).toBeLessThan(65);
});

test('an empty route has no length', () => expect(measure(new Route()).length).toBe(0));
