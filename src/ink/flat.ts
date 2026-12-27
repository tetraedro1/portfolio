import { STRIDE, type Surface } from './surface';

/** Longest run of points in one path: the width of the ink changes along the line. */
const RUN = 60;

/** The same line without a graphics card: no ink texture, but nothing is missing. */
export class FlatSurface implements Surface {
  private size = { width: 1, height: 1, density: 1 };

  constructor(private readonly context: CanvasRenderingContext2D) {}

  resize(width: number, height: number, density: number): void {
    this.size = { width, height, density };
  }

  draw(points: Float32Array, count: number): void {
    const { context, size } = this;
    context.setTransform(size.density, 0, 0, size.density, 0, 0);
    context.clearRect(0, 0, size.width, size.height);
    context.lineCap = context.lineJoin = 'round';

    const width = (i: number) => points[i * STRIDE + 2];
    const isRed = (i: number) => points[i * STRIDE + 3] > 0.5;
    let i = 0;
    while (i < count - 1) {
      if (!width(i)) {
        i++;
        continue;
      }
      context.beginPath();
      context.strokeStyle = isRed(i) ? '#d12624' : '#17339e';
      context.lineWidth = width(i);
      context.moveTo(points[i * STRIDE], points[i * STRIDE + 1]);
      let j = i + 1;
      while (j < count && width(j) && isRed(j) === isRed(i) && j - i < RUN) {
        context.lineTo(points[j * STRIDE], points[j * STRIDE + 1]);
        j++;
      }
      context.stroke();
      i = Math.max(i + 1, j - 1);
    }
  }
}
