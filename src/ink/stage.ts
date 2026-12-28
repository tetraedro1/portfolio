import { FlatSurface } from './flat';
import type { Surface } from './surface';
import { WebGLSurface } from './webgl';
import { clamp } from '../util/math';

/** The canvas is this much taller than the window at each end, so scrolling is free. */
const SPARE = 320;

/** The canvas: how big it is, where it is on the page and what paints on it. */
export class Stage {
  /** Where the canvas begins, from the top of the page. */
  top = 0;
  private height = 0;
  private readonly surface: Surface;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly page: HTMLElement,
    bytes: number,
    private readonly changed: () => void,
  ) {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    });
    this.surface = gl
      ? new WebGLSurface(gl, bytes, changed)
      : new FlatSurface(canvas.getContext('2d')!);
    // without a graphics card there is no ink: what was handwritten is read as text
    const { classList } = document.documentElement;
    canvas.addEventListener('webglcontextlost', () => classList.add('dry'));
    canvas.addEventListener('webglcontextrestored', () => classList.remove('dry'));
    addEventListener('scroll', () => this.follow(), { passive: true });
  }

  /** The bottom edge of the window, on the canvas. */
  get floor(): number {
    return innerHeight + scrollY - this.top - 8;
  }

  /** Matches the canvas to the window and the page. `coarse`: fewer pixels, for slow machines. */
  fit(coarse: boolean): void {
    const width = document.documentElement.clientWidth;
    const pageHeight = this.page.offsetHeight || innerHeight;
    const density = coarse ? 1 : Math.min(devicePixelRatio || 1, 2.5);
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

  draw(points: Float32Array, count: number, bare: boolean, state: 'drawing' | 'done'): void {
    this.surface.draw(points, count, bare);
    this.canvas.dataset.state = state;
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
    this.changed();
  }
}
