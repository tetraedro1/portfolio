/** Values per point in the buffer: x, y, width, ink (0 blue, 1 red), length so far. */
export const STRIDE = 5;

export const INK_COLOURS = { blue: [0.09, 0.2, 0.62], red: [0.82, 0.15, 0.14] } as const;

/** Something that can show the line: the graphics card, or a plain canvas. */
export interface Surface {
  resize(width: number, height: number, density: number): void;
  /** Draws `count` points; 0 leaves the paper blank. `bare` shows the points instead of the ink. */
  draw(points: Float32Array, count: number, bare: boolean): void;
}
