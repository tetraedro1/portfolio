/** Slower than this, a frame is noticed. */
const SLOW_MS = 45;
const IN_A_ROW = 8;

/**
 * Tells whether this computer can keep up. Without a graphics card (a remote
 * desktop, an office laptop) the ink takes ten times longer to paint.
 */
export class Pace {
  private slow = 0;

  get struggling(): boolean {
    return this.slow >= IN_A_ROW;
  }

  tick(milliseconds: number): void {
    if (this.struggling) return;
    this.slow = milliseconds > SLOW_MS ? this.slow + 1 : 0;
  }
}
