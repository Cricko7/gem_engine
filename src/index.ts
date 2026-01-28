import './engine';
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const gl = canvas?.getContext('webgl');

if (gl) {
  gl.clearColor(0.2, 0.3, 0.3, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

function loop() {
  requestAnimationFrame(loop);
}
loop();
