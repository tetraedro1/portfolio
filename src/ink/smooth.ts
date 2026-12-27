import type { Dot, Point } from './points';

/**
 * Turns control points into a drawn curve: a Catmull-Rom spline between
 * corners, sampled every `step` pixels.
 */
export function smooth(points: Point[], step = 3): Dot[] {
  const out: Dot[] = [];
  let from = 0;
  while (from < points.length - 1) {
    let to = from + 1;
    while (to < points.length - 1 && !points[to][2]) to++;
    for (let i = from; i < to; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const p0 = i > from ? points[i - 1] : p1;
      const p3 = i + 1 < to ? points[i + 2] : p2;
      const samples = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = out.length ? 1 : 0; k <= samples; k++)
        out.push([
          spline(p0[0], p1[0], p2[0], p3[0], k / samples),
          spline(p0[1], p1[1], p2[1], p3[1], k / samples),
        ]);
    }
    from = to;
  }
  return out;
}

function spline(a: number, b: number, c: number, d: number, t: number): number {
  return (
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t)
  );
}

/** A cubic Bézier curve on one axis. */
export function bezier(a: number, b: number, c: number, d: number, t: number): number {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

/** The same drawing as an SVG path, for the places where the canvas does not reach. */
export function svgPath(strokes: Point[][]): string {
  return strokes
    .map(
      (s) =>
        'M' +
        smooth(s, 4)
          .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
          .join('L'),
    )
    .join('');
}
