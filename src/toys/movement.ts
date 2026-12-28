/** The size at which the camera is looked at. Enough to follow a hand, not to know whose it is. */
export const SEEN = { width: 64, height: 48 };

/** How much a grey must change, from 0 to 255, to count. */
const THRESHOLD = 20;
/** Shares of the picture: less is noise, more is a light being switched on. */
const LEAST = 0.0025;
const MOST = 0.35;

export interface Movement {
  /** Centre of what moved, from 0 to 1. */
  x: number;
  y: number;
  amount: number;
}

/**
 * Compares a frame with the one before it and says where something moved.
 * It keeps the new greys in `before` and leaves in `frame` only what changed,
 * in blue, so the visitor sees exactly what the page sees.
 */
export function movement(frame: Uint8ClampedArray, before: Float32Array): Movement | null {
  const { width, height } = SEEN;
  let sum = 0;
  let x = 0;
  let y = 0;
  for (let p = 0, i = 0; p < before.length; p++, i += 4) {
    const grey = (frame[i] + frame[i + 1] + frame[i + 2]) / 3;
    const change = Math.abs(grey - before[p]);
    const moved = change > THRESHOLD ? change : 0;
    before[p] = grey;
    sum += moved;
    x += moved * (p % width);
    y += moved * Math.floor(p / width);
    frame[i] = 23;
    frame[i + 1] = 51;
    frame[i + 2] = 158;
    frame[i + 3] = moved * 4;
  }
  const amount = sum / (before.length * 255);
  if (amount < LEAST || amount > MOST) return null;
  return { x: x / sum / width, y: y / sum / height, amount };
}
