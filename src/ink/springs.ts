/** Pixels around the pointer that it pushes. */
const REACH = 78;
const STIFFNESS = 130;
const DAMPING = 13;

export interface Pointer {
  x: number;
  y: number;
  /** From 0, still, to about 1, moving fast. */
  force: number;
}

/** Every point of the line hangs from its place by a spring. */
export class Springs {
  readonly dx: Float32Array;
  readonly dy: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;

  constructor(count: number) {
    this.dx = new Float32Array(count);
    this.dy = new Float32Array(count);
    this.vx = new Float32Array(count);
    this.vy = new Float32Array(count);
  }

  reset(): void {
    for (const values of [this.dx, this.dy, this.vx, this.vy]) values.fill(0);
  }

  push(i: number, x: number, y: number, pointer: Pointer, dt: number): void {
    const ax = x + this.dx[i] - pointer.x;
    const ay = y + this.dy[i] - pointer.y;
    const squared = ax * ax + ay * ay;
    if (squared >= REACH * REACH) return;
    const distance = Math.sqrt(squared) || 1;
    const force = (1 - distance / REACH) ** 2 * pointer.force * 2600 * dt;
    this.vx[i] += (ax / distance) * force;
    this.vy[i] += (ay / distance) * force;
  }

  /** The springs let go and the ink falls to the bottom of the window. */
  fall(i: number, y: number, floor: number, dt: number): void {
    this.vy[i] += (900 + 3400 * Math.abs(Math.sin(i * 0.0113) * Math.cos(i * 0.0031))) * dt;
    this.vx[i] += Math.sin(i * 0.047) * 500 * dt;
    if (y + this.dy[i] > floor) {
      this.dy[i] = floor - y;
      this.vy[i] *= -0.3;
      this.vx[i] *= 0.7;
    }
  }

  /** Moves one point; false when it is back in its place. */
  settle(i: number, dt: number, falling: boolean): boolean {
    const { dx, dy, vx, vy } = this;
    if (!(dx[i] || dy[i] || vx[i] || vy[i])) return false;
    const pull = falling ? 0 : STIFFNESS;
    vx[i] += (-dx[i] * pull - vx[i] * DAMPING) * dt;
    vy[i] += (-dy[i] * pull - vy[i] * (falling ? 1 : DAMPING)) * dt;
    dx[i] += vx[i] * dt;
    dy[i] += vy[i] * dt;
    if (Math.abs(dx[i]) + Math.abs(dy[i]) + Math.abs(vx[i]) + Math.abs(vy[i]) > 0.04) return true;
    dx[i] = dy[i] = vx[i] = vy[i] = 0;
    return false;
  }
}
