import { clamp } from '../util/math';
import type { Line } from './measure';

/** The stretch of the line on the paper going from [from0, to0] to [from1, to1]. */
export interface Run {
  elapsed: number;
  duration: number;
  from0: number;
  to0: number;
  from1: number;
  to1: number;
  /** The sheet we are travelling to: replaces the joined line when it ends. */
  then?: Line;
  /** Something changed on that sheet meanwhile: draw it from this length on. */
  rest?: number;
}

/** Milliseconds to write a whole sheet, or only a correction. */
export const writingTime = (length: number) => clamp(length * 0.34, 900, 3400);
export const amendTime = (length: number) => clamp(length * 1.1, 300, 2200);
