// WebGL 기반 라인 차트 컴포넌트
import { useRef, useEffect } from "react";
import { createPickingFramebuffer, drawPickingScene, getPickedIndex } from "../utils/picking";
import { useVirtualDomOverlay } from "../hooks/useVirtualDomOverlay";
import { ChartProps } from "../types/types";

interface ExtendedWebGLContext extends WebGLRenderingContext {
  pickingProgram: WebGLProgram;
}

const vertexShaderSource = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentShaderSource = `
  precision mediump float;
  void main() {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  }
`;

export default function WebGLLineChart({ x, y, width, height }: ChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<ExtendedWebGLContext | null>(null);
  const framebufferRef = useRef<{ framebuffer: WebGLFramebuffer; texture: WebGLTexture; renderbuffer: WebGLRenderbuffer; } | null>(null);

  const { showOverlay, OverlayPortal } = useVirtualDomOverlay(canvasRef);

  useEffect(() => {
    console.log('WebGLLineChart data:', { x, y, width, height });
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl");
    if (!gl) return;
    glRef.current = gl as ExtendedWebGLContext;

    // Create shaders
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) return;

    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(vertexShader);
    gl.compileShader(fragmentShader);

    // Create program
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.useProgram(program);

    // Create buffer
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    // Normalize coordinates
    const minX = x.reduce((min, val) => Math.min(min, val), Infinity);
    const maxX = x.reduce((max, val) => Math.max(max, val), -Infinity);
    const minY = y.reduce((min, val) => Math.min(min, val), Infinity);
    const maxY = y.reduce((max, val) => Math.max(max, val), -Infinity);

    const normalizedX = x.map(v => (v - minX) / (maxX - minX) * 2 - 1);
    const normalizedY = y.map(v => (v - minY) / (maxY - minY) * 2 - 1);
    const positions = new Float32Array(normalizedX.map((v, i) => [v, normalizedY[i]]).flat());

    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    // Set up attributes
    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    // Clear and draw
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.LINE_STRIP, 0, x.length);

    // Create offscreen framebuffer for picking
    framebufferRef.current = createPickingFramebuffer(gl, width, height);

  }, [x, y, width, height]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const gl = glRef.current;
    if (!canvas || !gl || !framebufferRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    // Draw picking scene to framebuffer
    drawPickingScene(gl, x.map((xv, i) => [xv, y[i]]), gl.pickingProgram, framebufferRef.current.framebuffer);

    const index = getPickedIndex(gl, framebufferRef.current.framebuffer, offsetX, offsetY, height);
    if (index >= 0 && index < x.length) {
      showOverlay(offsetX, offsetY, (
        <div>
          <b>X:</b> {x[index]}<br/>
          <b>Y:</b> {y[index].toFixed(2)}
        </div>
      ));
    }
  };

  return (
    <div style={{ position: "relative", width, height }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onClick={handleClick}
      />
      <OverlayPortal />
    </div>
  );
}
