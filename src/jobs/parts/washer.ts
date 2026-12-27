import type { Dot } from '../../ink/points';
import { mix, TAU } from '../../util/math';
import { INPUTS, PICTURE } from './brain';

export type Kind = 'ok' | 'crack' | 'hole';

/** A washer: rim and hole. Bad ones are cracked, or have the hole off centre. */
export interface Washer {
  kind: Kind;
  angle: number;
  gap: number;
  offset: number;
  radius: number;
  hole: number;
}

const between = (min: number, max: number) => mix(min, max, Math.random());

export const newWasher = (kind: Kind): Washer => ({
  kind,
  angle: between(0, TAU),
  gap: between(0.75, 1.05),
  offset: between(0.2, 0.26),
  radius: between(0.37, 0.41),
  hole: between(0.15, 0.18),
});

function ring(x: number, y: number, radius: number, from: number, to: number): Dot[] {
  return Array.from({ length: 27 }, (_, k): Dot => {
    const angle = mix(from, to, k / 26);
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
}

/** The strokes of a washer in a box of side 1. */
export function outline(washer: Washer, turn = 0, zoom = 1): Dot[][] {
  const { kind, gap, radius, hole } = washer;
  const a = washer.angle + turn;
  const offset = kind === 'hole' ? washer.offset * zoom : 0;
  const x = 0.5 + Math.cos(a) * offset;
  const y = 0.5 + Math.sin(a) * offset;
  const rim =
    kind === 'crack'
      ? ring(0.5, 0.5, radius * zoom, a + gap / 2, a + TAU - gap / 2)
      : ring(0.5, 0.5, radius * zoom, a, a + TAU + 0.12);
  return [rim, ring(x, y, hole * zoom, a, a + TAU + 0.12)];
}

const brush = (size: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return { canvas, context: canvas.getContext('2d', { willReadFrequently: true })! };
};

function paint(context: CanvasRenderingContext2D, strokes: Dot[][], width: number): void {
  const size = context.canvas.width;
  context.clearRect(0, 0, size, size);
  context.lineWidth = width;
  context.lineCap = 'round';
  context.strokeStyle = '#17339e';
  for (const stroke of strokes) {
    context.beginPath();
    for (const [x, y] of stroke) context.lineTo(x * size, y * size);
    context.stroke();
  }
}

export function portrait(washer: Washer): HTMLCanvasElement {
  const { canvas, context } = brush(200);
  paint(context, outline(washer), 7);
  return canvas;
}

let eye: { large: ReturnType<typeof brush>; small: ReturnType<typeof brush> } | undefined;

/** What the network sees: the washer drawn and shrunk to 14 × 14 greys. */
export function seen(washer: Washer, turn = 0, zoom = 1): Float32Array {
  eye ??= { large: brush(56), small: brush(PICTURE) };
  const { large, small } = eye;
  paint(large.context, outline(washer, turn, zoom), 5);
  small.context.imageSmoothingQuality = 'high';
  small.context.clearRect(0, 0, PICTURE, PICTURE);
  small.context.drawImage(large.canvas, 0, 0, PICTURE, PICTURE);
  const { data } = small.context.getImageData(0, 0, PICTURE, PICTURE);
  return Float32Array.from({ length: INPUTS }, (_, i) => data[i * 4 + 3] / 255);
}
