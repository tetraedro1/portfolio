import { ALPHABET } from './alphabet';
import { DRAWINGS, type DrawingId } from './drawings';
import type { Dot, Point } from './points';
import { bezier, smooth } from './smooth';
import { TAU } from '../util/math';

export const BLUE = 0;
export const RED = 1;
export type Ink = typeof BLUE | typeof RED;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface StrokeOptions {
  x?: number;
  y?: number;
  scale?: number;
  /** The pen leaves the paper to get here, instead of drawing its way over. */
  lift?: boolean;
  /** How much the hand trembles, in pixels. */
  wobble?: number;
}

/** Width of a space, on the same scale as the alphabet. */
const SPACE = 5.6;
/** Distance between baselines, in letter sizes, for a line height of 1. */
const LEADING = 1.9;

/**
 * Everything the pen draws on one sheet, in the order it draws it.
 *
 * Positions, widths and inks are kept in parallel arrays because the renderer
 * reads thousands of them on every frame. A width of 0 means the pen is in the air.
 */
export class Route {
  readonly x: number[] = [];
  readonly y: number[] = [];
  readonly w: number[] = [];
  readonly c: Ink[] = [];
  /** Named stretches of the line: [first point, last point]. */
  readonly parts: Record<string, [number, number]> = {};
  /** Where the red corrections begin, or -1. */
  marks = -1;

  private width = 2;
  private ink: Ink = BLUE;
  private seed: number;

  constructor(
    seed = 7,
    private readonly pageWidth = 1440,
  ) {
    this.seed = seed;
  }

  /** A repeatable tremor between -0.5 and 0.5: a sheet drawn twice comes out the same. */
  tremor(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647 - 0.5;
  }

  get end(): Dot | null {
    const last = this.x.length - 1;
    return last < 0 ? null : [this.x[last], this.y[last]];
  }

  pen(width: number, ink: Ink = this.ink): this {
    this.width = width;
    this.ink = ink;
    return this;
  }

  add(x: number, y: number, width = this.width): this {
    this.x.push(x);
    this.y.push(y);
    this.w.push(width);
    this.c.push(this.ink);
    return this;
  }

  /** Goes to a point: through the air, or swinging over with the pen on the paper. */
  move(x: number, y: number, lift = false): this {
    const end = this.end;
    if (!end) return this;
    const [fromX, fromY] = end;
    const distance = Math.hypot(x - fromX, y - fromY);
    if (distance < 1) return this;
    if (lift) return this.add(fromX, fromY, 0).add(x, y, 0);

    // leave in the direction the pen was already going
    const back = Math.max(0, this.x.length - 4);
    const dx = fromX - this.x[back];
    const dy = fromY - this.y[back];
    const speed = Math.hypot(dx, dy) || 1;
    const reach = Math.min(distance * 0.45, 140);
    const outX = fromX + (dx / speed) * reach;
    const outY = fromY + (dy / speed) * reach;
    const inX = outX + (x - outX) * 0.7;
    const inY = outY + (y - outY) * 0.7;
    const steps = Math.ceil(distance / 4);
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      this.add(bezier(fromX, outX, inX, x, t), bezier(fromY, outY, inY, y, t));
    }
    return this;
  }

  stroke(points: Point[], options: StrokeOptions = {}): this {
    const { x = 0, y = 0, scale = 1, lift = false, wobble = 0 } = options;
    const placed = points.map(([px, py, corner]): Point => [
      px * scale + x + this.tremor() * wobble,
      py * scale + y + this.tremor() * wobble,
      corner,
    ]);
    const curve = smooth(placed);
    if (!curve.length) return this;
    this.move(curve[0][0], curve[0][1], lift);
    for (const [cx, cy] of curve) this.add(cx, cy);
    return this;
  }

  art(drawing: DrawingId | Point[][], centreX: number, centreY: number, size: number): this {
    const strokes = typeof drawing === 'string' ? DRAWINGS[drawing] : drawing;
    const place = { x: centreX - size / 2, y: centreY - size / 2, scale: size / 100 };
    for (const s of strokes) this.stroke(s, { ...place, wobble: size * 0.006 });
    return this;
  }

  /** One of the drawings, or nothing if there is none with that name. */
  artOf(name: string, x: number, y: number, size: number, backwards = false): this {
    if (!Object.hasOwn(DRAWINGS, name)) return this;
    const strokes = DRAWINGS[name as DrawingId];
    return this.art(backwards ? strokes.map((s) => [...s].reverse()) : strokes, x, y, size);
  }

  mark(name: string, draw: () => void): this {
    const start = this.x.length;
    draw();
    this.parts[name] = [start, this.x.length];
    return this;
  }

  /** The red pen: a loose circle around something. */
  ring(box: Box, pad = 8): this {
    const points: Point[] = [];
    for (let k = 0; k <= 13; k++) {
      const angle = -2.2 + (k / 12) * TAU;
      const grow = 1 + (k / 13 - 0.5) * 0.09;
      points.push([
        box.x + box.w / 2 + Math.cos(angle) * (box.w / 2 + pad * 1.5) * grow + this.tremor() * 2,
        box.y + box.h / 2 + Math.sin(angle) * (box.h / 2 + pad) * grow + this.tremor() * 2,
      ]);
    }
    return this.stroke(points, { lift: true });
  }

  /** The red pen: crossed out twice, there and back. */
  strike(box: Box): this {
    const y = box.y + box.h * 0.56;
    return this.stroke(
      [
        [box.x - 3, y + this.tremor() * 3],
        [box.x + box.w * 0.5, y - 2],
        [box.x + box.w + 4, y + this.tremor() * 3, 1],
        [box.x + 2, y + box.h * 0.2],
      ],
      { lift: true },
    );
  }

  /** The red pen: a tick with its corner at (x + a third, y). */
  tick(x: number, y: number, size = 14): this {
    const points: Point[] = [
      [x, y - size * 0.4],
      [x + size * 0.32, y, 1],
      [x + size, y - size * 1.1],
    ];
    return this.stroke(points, { lift: true });
  }

  /** Down the right-hand edge of the page, so the line never runs over a paragraph. */
  edge(y: number): this {
    const [endX, endY] = this.end ?? [0, 0];
    const x = this.pageWidth - 5;
    const bend = Math.min(70, Math.abs(y - endY) * 0.3);
    return this.stroke([
      [Math.min(endX + 14, x - 3), endY + 4],
      [Math.max(endX + 15, x - 22), endY + bend * 0.3],
      [x - 1, endY + bend],
      [x + 1, (endY + y) / 2],
      [x - 1, y - bend * 0.6],
    ]);
  }

  /** Handwriting. `y` is the first baseline. */
  text(lines: string[], x: number, y: number, size: number, leading = 1.5): this {
    const scale = size / 10;
    lines.forEach((line, row) => {
      let cursor = x;
      for (const ch of line) {
        if (ch === ' ') {
          cursor += SPACE * scale;
          continue;
        }
        const glyph = ALPHABET[ch] ?? ALPHABET['.'];
        const slant = this.tremor() * 0.03;
        for (const s of glyph.strokes) {
          const slanted = s.map(([px, py, corner]): Point => [px - py * slant, py, corner]);
          this.stroke(slanted, {
            x: cursor,
            y: y + row * size * leading * LEADING + this.tremor() * size * 0.09,
            scale: scale * (1 + this.tremor() * 0.07),
            lift: true,
            wobble: scale * 0.35,
          });
        }
        cursor += glyph.width * scale;
      }
    });
    return this;
  }
}

/** Width in pixels of a handwritten text. */
export function inkWidth(text: string, size: number): number {
  let width = 0;
  for (const ch of text) width += ch === ' ' ? SPACE : (ALPHABET[ch] ?? ALPHABET['.']).width;
  return (width * size) / 10;
}

/** Splits a handwritten text into lines no wider than `max` pixels. */
export function inkLines(text: string, size: number, max: number): string[] {
  const lines = [''];
  for (const word of text.trim().split(/\s+/)) {
    const line = lines[lines.length - 1];
    const longer = line ? `${line} ${word}` : word;
    if (line && inkWidth(longer, size) > max) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}
