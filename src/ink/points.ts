/** A control point. `1` in third place marks a sharp corner. */
export type Point = [x: number, y: number, corner?: 1];
export type Dot = [x: number, y: number];

/** Reads «8,-8.5 5,-10 / 1,2! 3,4»: strokes split by a slash, `!` for corners. */
export function parseStrokes(path: string): Point[][] {
  return path.split(' / ').map((stroke) =>
    stroke.split(' ').map((point): Point => {
      const [x, y] = point.replace('!', '').split(',').map(Number);
      return point.endsWith('!') ? [x, y, 1] : [x, y];
    }),
  );
}
