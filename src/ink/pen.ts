import { FlatSurface } from './flat';
import { firstDifference, join, type Line, measure, slice } from './measure';
import type { Route } from './route';
import { Springs } from './springs';
import { STRIDE, type Surface } from './surface';
import { WebGLSurface } from './webgl';
import { clamp, easeInOut, easeOut, mix } from '../util/math';

/** The canvas is this much taller than the window at each end, so scrolling is free. */
const SPARE = 320;
const FALL_SECONDS = 2.4;

/** The stretch of the line on the paper going from [from0, to0] to [from1, to1]. */
interface Run {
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

const writingTime = (length: number) => clamp(length * 0.34, 900, 3400);

/**
 * One pen and one line. What you see is a stretch of that line, so changing
 * sheet means unravelling it on one side while it is written on the other.
 */
export class Pen {
  /** No movement: every drawing appears finished. */
  still = false;
  /** Shows the points under the ink. */
  bare = false;
  /** Width of the pulse that runs along a finished line; 0 for none. */
  pulse = 0;

  private line: Line | null = null;
  private from = 0;
  private to = 0;
  private run: Run | null = null;
  private highlighted: string | null = null;

  private readonly count: number;
  private readonly points: Float32Array;
  private readonly springs: Springs;
  private readonly surface: Surface;
  private readonly pointer = { x: -1e4, y: -1e4, force: 0 };
  private falling = 0;

  private top = 0;
  private height = 0;
  private time = 0;
  private lastFrame = 0;
  private awakeUntil = 0;
  private looping = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly page: HTMLElement,
  ) {
    const small = Math.min(innerWidth, innerHeight) < 600;
    this.count = small ? 9000 : 13000;
    this.points = new Float32Array(this.count * STRIDE);
    this.springs = new Springs(this.count);
    this.surface = this.createSurface();
    addEventListener('scroll', () => this.follow(), { passive: true });
    addEventListener('pointermove', (e) => this.nudge(e.clientX, e.clientY), { passive: true });
  }

  get busy(): boolean {
    return this.run !== null;
  }

  get length(): number {
    return this.line?.length ?? 0;
  }

  get pointCount(): number {
    return this.count;
  }

  /** To another sheet. `scrolled` is how far down the previous one was. */
  travel(route: Route, scrolled: number): void {
    const next = measure(route);
    if (!this.line?.length || this.still) return this.write(next);
    const old = slice(this.line, this.from, this.to);
    const all = join(old, next, scrolled);
    this.line = { ...all, marksAt: all.length, parts: {} };
    this.from = 0;
    this.to = all.length - next.length;
    this.start({ duration: 1500, from1: this.to, to1: all.length, then: next });
  }

  /**
   * The same sheet, something changed: what was already drawn stays and only the
   * rest is written. `snap`: nothing is new, it has only moved.
   */
  amend(route: Route, snap: boolean): void {
    const next = measure(route);
    if (this.still || !this.line) return this.write(next);
    if (this.run?.then) {
      this.run.then = next;
      if (!snap) this.run.rest = next.marksAt;
      return this.wake();
    }
    if (snap) {
      if (this.run) {
        this.run.to1 = next.length;
        this.run.to0 = Math.min(this.run.to0, next.length);
      } else this.to = next.length;
      this.line = next;
      this.from = 0;
      return this.wake();
    }
    const same = firstDifference(this.line, next);
    if (same === this.line.x.length && same === next.x.length) return;
    const kept = Math.max(next.marksAt, next.at[Math.max(0, same - 1)] ?? 0);
    this.to = Math.min(next.length, kept, this.run ? this.to : Infinity);
    this.line = next;
    this.from = 0;
    this.start({ duration: clamp((next.length - this.to) * 1.1, 300, 2200), to1: next.length });
  }

  redrawAll(route: Route): void {
    this.write(measure(route));
  }

  /** Matches the canvas to the window and the page. */
  fit(): void {
    const width = document.documentElement.clientWidth;
    const pageHeight = this.page.offsetHeight || innerHeight;
    const density = Math.min(devicePixelRatio || 1, 2.5);
    this.height = Math.min(innerHeight + SPARE * 2, Math.max(pageHeight, innerHeight));
    const pixels = {
      width: Math.round(width * density),
      height: Math.round(this.height * density),
    };
    if (this.canvas.width !== pixels.width || this.canvas.height !== pixels.height) {
      Object.assign(this.canvas, pixels);
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    this.surface.resize(width, this.height, density);
    this.place(this.wantedTop());
  }

  highlight(part: string | null): void {
    this.highlighted = part;
    this.wake();
  }

  /** Something passes near the line and pushes it. Window coordinates. */
  nudge(x: number, y: number, force?: number): void {
    const moved = Math.hypot(x - this.pointer.x, y - this.pointer.y);
    const added = force ?? Math.min(moved, 200) / 260;
    this.pointer.force = Math.min(force ? 1.6 : 1, this.pointer.force + added);
    this.pointer.x = x;
    this.pointer.y = y;
    if (!this.still) this.wake();
  }

  drop(): void {
    this.falling = FALL_SECONDS;
    this.wake(4000);
  }

  setStill(still: boolean): void {
    this.still = still;
    if (still) this.springs.reset();
  }

  wake(milliseconds = 400): void {
    this.awakeUntil = Math.max(this.awakeUntil, performance.now() + milliseconds);
    if (this.looping) return;
    this.looping = true;
    this.lastFrame = 0;
    requestAnimationFrame(this.frame);
  }

  private write(line: Line): void {
    this.line = line;
    this.from = 0;
    this.to = this.still ? line.length : 0;
    if (this.still) {
      this.run = null;
      return this.wake();
    }
    this.start({ duration: writingTime(line.length), to1: line.length });
  }

  private start(run: Pick<Run, 'duration' | 'to1'> & Partial<Run>): void {
    this.run = { elapsed: 0, from0: this.from, to0: this.to, from1: 0, ...run };
    this.wake();
  }

  private createSurface(): Surface {
    const gl = this.canvas.getContext('webgl2', {
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    });
    return gl
      ? new WebGLSurface(gl, this.points.byteLength, () => this.wake())
      : new FlatSurface(this.canvas.getContext('2d')!);
  }

  private wantedTop(): number {
    const lowest = Math.max(0, this.page.offsetHeight - this.height);
    return Math.round(clamp(scrollY - SPARE, 0, lowest));
  }

  /** The canvas scrolls with the page, and only moves when it is about to run out. */
  private follow(): void {
    const wanted = this.wantedTop();
    const atAnEnd = wanted === 0 || wanted >= this.page.offsetHeight - this.height - 1;
    if (Math.abs(wanted - this.top) > SPARE * 0.55 || (atAnEnd && wanted !== this.top))
      this.place(wanted);
  }

  private place(top: number): void {
    this.top = top;
    this.canvas.style.top = `${top}px`;
    this.wake(120);
  }

  private readonly frame = (now: number): void => {
    // after a pause the first frame counts as a normal one
    const elapsed = this.lastFrame ? Math.max(0, now - this.lastFrame) / 1000 : 0.016;
    this.lastFrame = now;
    const dt = Math.min(0.04, elapsed);
    this.time += dt;
    if (this.run) this.advance(this.run, Math.min(0.3, elapsed));
    this.pointer.force *= Math.exp(-dt * 5);
    this.falling = Math.max(0, this.falling - dt);

    const swinging = this.fill(dt);
    this.surface.draw(this.points, this.to > this.from ? this.count : 0, this.bare);
    this.canvas.dataset.state = this.run ? 'drawing' : 'done';

    const beating = this.pulse > 0 && !this.still;
    const active = this.run || swinging || beating || this.falling || this.pointer.force > 0.01;
    if (active || now < this.awakeUntil) requestAnimationFrame(this.frame);
    else this.looping = false;
  };

  private advance(run: Run, seconds: number): void {
    run.elapsed += seconds * 1000;
    const t = Math.min(1, run.elapsed / run.duration);
    if (run.then) {
      // the new sheet starts being written a little before the old one unravels
      this.to = mix(run.to0, run.to1, easeInOut(Math.min(1, t * 1.12)));
      this.from = mix(run.from0, run.from1, easeInOut(clamp(t * 1.12 - 0.12)));
    } else this.to = mix(run.to0, run.to1, easeOut(t));
    if (t < 1) return;

    this.run = null;
    if (!run.then) return;
    this.line = run.then;
    this.from = 0;
    this.to = run.then.length;
    if (run.rest === undefined || run.rest >= this.to) return;
    this.to = run.rest;
    const left = run.then.length - this.to;
    this.start({ duration: clamp(left * 1.1, 300, 2200), to1: run.then.length });
  }

  /** Works out where every point is now. True while any of them is still swinging. */
  private fill(dt: number): boolean {
    if (!this.line?.length) return false;
    const { line, springs, points, count, pointer } = this;
    const { x, y, w, c, at } = line;
    const pushed = !this.still && pointer.force > 0.01;
    const local = { ...pointer, y: pointer.y + scrollY - this.top };
    const falling = this.falling > 0.4;
    const floor = innerHeight + scrollY - this.top - 8;
    const beating = this.pulse > 0 && !this.still && !this.run;
    const beat = ((this.time * 0.11) % 1) * line.length;
    const part = this.highlighted ? line.parts[this.highlighted] : undefined;
    const thickFrom = part ? at[Math.min(part[0], at.length - 1)] : Infinity;
    const thickTo = part ? at[Math.min(part[1], at.length - 1)] : -Infinity;

    let swinging = false;
    let next = 1;
    for (let i = 0; i < count; i++) {
      const s = mix(this.from, this.to, i / (count - 1));
      while (next < x.length - 1 && at[next] < s) next++;
      const last = next - 1;
      const t = clamp((s - at[last]) / (at[next] - at[last] || 1));
      const px = mix(x[last], x[next], t);
      const py = mix(y[last], y[next], t) - this.top;
      if (pushed) springs.push(i, px, py, local, dt);
      if (falling) springs.fall(i, py, floor, dt);
      if (springs.settle(i, dt, falling)) swinging = true;

      let width = w[last] && w[next] ? mix(w[last], w[next], t) : 0;
      if (width) {
        width *= 0.9 + 0.2 * Math.sin(s * 0.021 + Math.sin(s * 0.0063) * 3);
        if (beating) width += Math.exp(-(((s - beat) / 34) ** 2)) * this.pulse;
        if (s >= thickFrom && s <= thickTo) width *= 1.5;
      }
      const o = i * STRIDE;
      points[o] = px + springs.dx[i];
      points[o + 1] = py + springs.dy[i];
      points[o + 2] = width;
      points[o + 3] = c[next];
      points[o + 4] = s;
    }
    return swinging;
  }
}
