export class Entity {
  vertices: Float32Array;
  componentsPerVertex: number = 4; // pos + normal

  constructor(vertices: Float32Array, componentsPerVertex?: number) {
    this.vertices = vertices;
    if (componentsPerVertex) this.componentsPerVertex = componentsPerVertex;
  }

  update(time: number) {}

  render(renderer: any, shader: any) {
    const gl = renderer.gl;
    
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(shader.program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, this.componentsPerVertex * 4, 0);

    const normalLoc = gl.getAttribLocation(shader.program, 'a_normal');
    gl.enableVertexAttribArray(normalLoc);
    gl.vertexAttribPointer(normalLoc, 2, gl.FLOAT, false, this.componentsPerVertex * 4, 8);

    gl.drawArrays(gl.TRIANGLES, 0, this.vertices.length / this.componentsPerVertex);
  }
}
