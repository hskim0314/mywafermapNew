export const vertexShaderSrc = `
attribute vec2 a_position;
uniform mat4 u_matrix;
void main() {
  gl_Position = u_matrix * vec4(a_position, 0.0, 1.0);
  gl_PointSize = 6.0;
}`;

export const fragmentPickingShader = `
precision mediump float;
uniform vec3 u_idColor;
void main() {
  gl_FragColor = vec4(u_idColor, 1.0);
}`;

export function createShader(gl: { createShader: (arg0: any) => any; shaderSource: (arg0: any, arg1: any) => void; compileShader: (arg0: any) => void; }, type: any, source: any) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function createProgram(gl: { VERTEX_SHADER: any; FRAGMENT_SHADER: any; createProgram: () => any; attachShader: (arg0: any, arg1: any) => void; linkProgram: (arg0: any) => void; }, vsSrc: any, fsSrc: any) {
  const vs = createShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return program;
}