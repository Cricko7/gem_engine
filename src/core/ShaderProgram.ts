export class ShaderProgram {
  program: WebGLProgram;
  gl: WebGLRenderingContext;

  constructor(vertexSource: string, fragmentSource: string) {
    const canvas = document.querySelector('#canvas') as HTMLCanvasElement;
    this.gl = canvas!.getContext('webgl')!;
    this.program = this.createProgram(vertexSource, fragmentSource);
  }

  use() {
    this.gl.useProgram(this.program);
  }

  setUniform(name: string, value: number) {
    const loc = this.gl.getUniformLocation(this.program, name);
    if (loc) this.gl.uniform1f(loc, value);
  }

  private createProgram(vsSource: string, fsSource: string): WebGLProgram {
    const program = this.gl.createProgram()!;
    const vs = this.createShader(this.gl.VERTEX_SHADER, vsSource);
    const fs = this.createShader(this.gl.FRAGMENT_SHADER, fsSource);
    this.gl.attachShader(program, vs);
    this.gl.attachShader(program, fs);
    this.gl.linkProgram(program);
    return program;
  }

  private createShader(type: number, source: string): WebGLShader {
    const shader = this.gl.createShader(type)!;
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    return shader;
  }
}
