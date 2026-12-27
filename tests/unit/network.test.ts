import { expect, test } from 'vitest';
import { EDGES, NODES, WALK } from '../../src/net/network';

const key = (a: string, b: string) => [a, b].sort().join('-');

test('the line runs over every connection exactly once', () => {
  const walked = WALK.slice(1).map((id, i) => key(WALK[i], id));
  expect(new Set(walked).size).toBe(walked.length);
  expect(walked.sort()).toEqual(EDGES.map(([a, b]) => key(a, b)).sort());
});

test('it passes through every node', () => {
  expect(new Set(WALK)).toEqual(new Set(NODES.map((n) => n.id)));
});

test('connections only join neighbouring layers', () => {
  const layer = (id: string) => NODES.find((n) => n.id === id)!.layer;
  for (const [a, b] of EDGES) expect(layer(b) - layer(a)).toBe(1);
});
