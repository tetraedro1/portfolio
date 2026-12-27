import { FRAGMENT, VERTEX } from './shaders';
import { INK_COLOURS, STRIDE, type Surface } from './surface';

const UNIFORMS = ['size', 'density', 'blue', 'red', 'bare'] as const;

export class WebGLSurface implements Surface {
  private program!: WebGLProgram;
  private uniforms = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  private buffer!: WebGLBuffer;
  private size = { width: 1, height: 1, density: 1 };

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly bytes: number,
    onRestored: () => void,
  ) {
    this.prepare();
    gl.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    gl.canvas.addEventListener('webglcontextrestored', () => {
      this.prepare();
      onRestored();
    });
  }

  resize(width: number, height: number, density: number): void {
    this.size = { width, height, density };
  }

  draw(points: Float32Array, count: number, bare: boolean): void {
    const { gl, uniforms, size } = this;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (count < 2) return;

    gl.useProgram(this.program);
    // MAX: where the line crosses itself, the ink does not pile up
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.uniform2f(uniforms.size, size.width, size.height);
    gl.uniform1f(uniforms.density, size.density);
    gl.uniform3fv(uniforms.blue, INK_COLOURS.blue);
    gl.uniform3fv(uniforms.red, INK_COLOURS.red);
    gl.uniform1f(uniforms.bare, Number(bare));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count - 1);
  }

  private prepare(): void {
    const { gl } = this;
    this.program = gl.createProgram();
    gl.attachShader(this.program, this.compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(this.program, this.compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS) && !gl.isContextLost())
      console.error(gl.getProgramInfoLog(this.program));
    for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(this.program, name);

    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.bytes, gl.DYNAMIC_DRAW);
    // the same buffer read twice, one point apart: every instance sees its two ends
    const stride = STRIDE * 4;
    const layout = [
      { size: 4, offset: 0 },
      { size: 1, offset: 16 },
      { size: 4, offset: stride },
      { size: 1, offset: stride + 16 },
    ];
    layout.forEach(({ size, offset }, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(i, 1);
    });
  }

  private compile(type: number, source: string): WebGLShader {
    const { gl } = this;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
      console.error(gl.getShaderInfoLog(shader));
    return shader;
  }
}
