export class Renderer {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl')!;
  }

  clear() {
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.clearColor(0.1, 0.1, 0.2, 1);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }
}
