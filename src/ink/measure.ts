import { BLUE, type Ink, Route } from './route';

/** A route with its length worked out at every point, ready to be drawn. */
export interface Line {
  x: number[];
  y: number[];
  w: number[];
  c: Ink[];
  /** Distance the pen has covered when it reaches each point. */
  at: Float32Array;
  length: number;
  /** Length at which the red corrections begin. */
  marksAt: number;
  parts: Record<string, [number, number]>;
}

type Points = Pick<Line, 'x' | 'y' | 'w' | 'c'>;

/** The pen crosses the air this much faster than it writes... */
const AIR = 0.12;
/** ...but every lift costs a little. */
const LIFT = 6;
/** Tight curves have many points close together: the pen slows down in them. */
const SLOWEST = 1.7;

export function measureLine({ x, y, w, c }: Points): Omit<Line, 'marksAt' | 'parts'> {
  const at = new Float32Array(x.length);
  for (let i = 1; i < x.length; i++) {
    const distance = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    const inAir = !w[i] && !w[i - 1];
    const writing = Boolean(w[i] && w[i - 1]);
    at[i] =
      at[i - 1] + (inAir ? distance * AIR + LIFT : Math.max(writing ? SLOWEST : 0.001, distance));
  }
  return { x, y, w, c, at, length: at[at.length - 1] ?? 0 };
}

export function measure(route: Route): Line {
  const line = measureLine(route);
  const marksAt =
    route.marks < 0 ? line.length : (line.at[Math.min(route.marks, line.at.length - 1)] ?? 0);
  return { ...line, marksAt, parts: route.parts };
}

/** Only the stretch between two lengths. */
export function slice(line: Line, from: number, to: number): Points {
  let first = 0;
  while (first < line.at.length - 1 && line.at[first + 1] < from) first++;
  let last = first;
  while (last < line.at.length - 1 && line.at[last] < to) last++;
  const cut = <T>(list: T[]) => list.slice(first, last + 1);
  return { x: cut(line.x), y: cut(line.y), w: cut(line.w), c: cut(line.c) };
}

/** The first point that is not in the same place in both lines. */
export function firstDifference(a: Line, b: Line): number {
  const shortest = Math.min(a.x.length, b.x.length);
  let i = 0;
  while (i < shortest && Math.abs(a.x[i] - b.x[i]) + Math.abs(a.y[i] - b.y[i]) < 1) i++;
  return i;
}

/** The old stretch, the pen swinging over to the new sheet, and the new sheet. */
export function join(old: Points, next: Line, scrolled: number) {
  const y = old.y.map((v) => v - scrolled);
  const swing = new Route().pen(1.4);
  for (let i = Math.max(0, old.x.length - 4); i < old.x.length; i++) swing.add(old.x[i], y[i]);
  swing.move(next.x[0], next.y[0]);
  return measureLine({
    x: [...old.x, ...swing.x, ...next.x],
    y: [...y, ...swing.y, ...next.y],
    w: [...old.w, ...swing.w, ...next.w],
    c: [...old.c, ...swing.c.fill(BLUE), ...next.c],
  });
}
