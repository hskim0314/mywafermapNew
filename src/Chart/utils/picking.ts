export function encodeIndexToColor(index: number) {
  const r = (index >> 16) & 0xff;
  const g = (index >> 8) & 0xff;
  const b = index & 0xff;
  return [r / 255, g / 255, b / 255];
}

export function decodeColorToIndex(r: number, g: number, b: number) {
  return (r << 16) | (g << 8) | b;
}

export function createPickingFramebuffer(gl: { createFramebuffer: () => any; bindFramebuffer: (arg0: any, arg1: null) => void; FRAMEBUFFER: any; createTexture: () => any; bindTexture: (arg0: any, arg1: any) => void; TEXTURE_2D: any; texImage2D: (arg0: any, arg1: number, arg2: any, arg3: any, arg4: any, arg5: number, arg6: any, arg7: any, arg8: null) => void; RGBA: any; UNSIGNED_BYTE: any; texParameteri: (arg0: any, arg1: any, arg2: any) => void; TEXTURE_MIN_FILTER: any; NEAREST: any; TEXTURE_MAG_FILTER: any; createRenderbuffer: () => any; bindRenderbuffer: (arg0: any, arg1: any) => void; RENDERBUFFER: any; renderbufferStorage: (arg0: any, arg1: any, arg2: any, arg3: any) => void; DEPTH_COMPONENT16: any; framebufferTexture2D: (arg0: any, arg1: any, arg2: any, arg3: any, arg4: number) => void; COLOR_ATTACHMENT0: any; framebufferRenderbuffer: (arg0: any, arg1: any, arg2: any, arg3: any) => void; DEPTH_ATTACHMENT: any; }, width: any, height: any) {
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const renderbuffer = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, renderbuffer);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);

  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, renderbuffer);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { framebuffer, texture, renderbuffer };
}

export function drawPickingScene(gl: { bindFramebuffer: (arg0: any, arg1: null) => void; FRAMEBUFFER: any; clear: (arg0: number) => void; COLOR_BUFFER_BIT: number; DEPTH_BUFFER_BIT: number; useProgram: (arg0: any) => void; }, points: any[], program: any, framebuffer: any) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(program);
  points.forEach((pt: any, i: any) => {
    const color = encodeIndexToColor(i);
    // TODO: gl.uniforms, buffer update, draw call
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

export function getPickedIndex(gl: { bindFramebuffer: (arg0: any, arg1: null) => void; FRAMEBUFFER: any; readPixels: (arg0: any, arg1: number, arg2: number, arg3: number, arg4: any, arg5: any, arg6: Uint8Array<ArrayBuffer>) => void; RGBA: any; UNSIGNED_BYTE: any; }, framebuffer: any, x: any, y: number, height: number) {
  const pixel = new Uint8Array(4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.readPixels(x, height - y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return decodeColorToIndex(pixel[0], pixel[1], pixel[2]);
}