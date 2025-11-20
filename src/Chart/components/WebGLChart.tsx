// src/components/WebGLChart.tsx
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { downsample } from '../utils/downsample';
import { encodeIndexToColor, decodeColorToIndex } from '../utils/color';

interface Series {
  x: number[];
  y: number[];
}

interface Props {
  series: Series[];
  width: number;
  height: number;
  method: 'none' | 'lttb' | 'minmax' | 'grid';
  chartType: 'line' | 'scatter';
  pointSize: number;
}

interface ViewState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

const colors = [
  [0.12, 0.47, 0.71], // #1f77b4
  [1.00, 0.50, 0.05], // #ff7f0e
  [0.17, 0.63, 0.17], // #2ca02c
  [0.84, 0.15, 0.16], // #d62728
  [0.58, 0.40, 0.74], // #9467bd
  [0.55, 0.34, 0.29], // #8c564b
  [0.89, 0.47, 0.76], // #e377c2
  [0.50, 0.50, 0.50], // #7f7f7f
  [0.74, 0.74, 0.13], // #bcbd22
  [0.09, 0.75, 0.81], // #17becf
];

const vertexShaderSource = `
  attribute vec2 a_position;
  uniform vec2 u_scale;
  uniform vec2 u_offset;
  uniform float u_pointSize;
  void main() {
    vec2 scaled = a_position * u_scale + u_offset;
    gl_Position = vec4(scaled, 0, 1);
    gl_PointSize = u_pointSize;
  }
`;

const fragmentShaderSource = `
  precision mediump float;
  uniform vec3 u_color;
  void main() {
    gl_FragColor = vec4(u_color, 1.0);
  }
`;

const axisVertexShaderSource = `
  attribute vec2 a_position;
  uniform vec2 u_scale;
  uniform vec2 u_offset;
  void main() {
    vec2 scaled = a_position * u_scale + u_offset;
    gl_Position = vec4(scaled, 0, 1);
  }
`;

const axisFragmentShaderSource = `
  precision mediump float;
  uniform vec3 u_color;
  void main() {
    gl_FragColor = vec4(u_color, 1.0);
  }
`;

const WebGLChart = React.forwardRef<{ resetZoom: () => void }, Props>(({ series, width, height, method, chartType, pointSize }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [viewState, setViewState] = useState<ViewState>({
    scale: 1,
    offsetX: 0,
    offsetY: 0
  });
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [highlight, setHighlight] = useState<{ seriesIndex: number; pointIndex: number } | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);

  const resetZoom = () => {
    setViewState({
      scale: 1,
      offsetX: 0,
      offsetY: 0
    });
  };

  React.useImperativeHandle(ref, () => ({
    resetZoom
  }));

  const [xs, ys] = useMemo(() => {
    const points = downsample(series[0].x, series[0].y, method);
    return [points.map(p => p.x), points.map(p => p.y)];
  }, [series, method]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl');
    if (!gl) return;

    // Set canvas size
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);

    // Create shaders for data
    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);

    // Create program for data
    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.useProgram(program);

    // Create shaders for axes
    const axisVertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(axisVertexShader, axisVertexShaderSource);
    gl.compileShader(axisVertexShader);

    const axisFragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(axisFragmentShader, axisFragmentShaderSource);
    gl.compileShader(axisFragmentShader);

    // Create program for axes
    const axisProgram = gl.createProgram()!;
    gl.attachShader(axisProgram, axisVertexShader);
    gl.attachShader(axisProgram, axisFragmentShader);
    gl.linkProgram(axisProgram);

    // Get attribute and uniform locations for data
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const colorLocation = gl.getUniformLocation(program, 'u_color');
    const scaleLocation = gl.getUniformLocation(program, 'u_scale');
    const offsetLocation = gl.getUniformLocation(program, 'u_offset');
    const pointSizeLocation = gl.getUniformLocation(program, 'u_pointSize');

    // Get attribute and uniform locations for axes
    const axisPositionLocation = gl.getAttribLocation(axisProgram, 'a_position');
    const axisColorLocation = gl.getUniformLocation(axisProgram, 'u_color');
    const axisScaleLocation = gl.getUniformLocation(axisProgram, 'u_scale');
    const axisOffsetLocation = gl.getUniformLocation(axisProgram, 'u_offset');

    // Find min/max values across all series
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    series.forEach(s => {
      const points = downsample(s.x, s.y, method);
      points.forEach(p => {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      });
    });

    // Add some padding
    const padding = 0.1;
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;
    minX -= rangeX * padding;
    maxX += rangeX * padding;
    minY -= rangeY * padding;
    maxY += rangeY * padding;

    const draw = () => {
      // Clear canvas
      gl.clearColor(1.0, 1.0, 1.0, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Draw axes
      gl.useProgram(axisProgram);
      gl.uniform2f(axisScaleLocation, viewState.scale, viewState.scale);
      gl.uniform2f(axisOffsetLocation, viewState.offsetX, viewState.offsetY);
      gl.uniform3f(axisColorLocation, 0, 0, 0);

      // Draw x-axis
      const xAxisVertices = new Float32Array([
        -1, -1,
        1, -1
      ]);
      const xAxisBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, xAxisBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, xAxisVertices, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(axisPositionLocation);
      gl.vertexAttribPointer(axisPositionLocation, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 2);

      // Draw y-axis
      const yAxisVertices = new Float32Array([
        -1, -1,
        -1, 1
      ]);
      const yAxisBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, yAxisBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, yAxisVertices, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(axisPositionLocation);
      gl.vertexAttribPointer(axisPositionLocation, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 2);

      // Draw grid lines
      gl.uniform3f(axisColorLocation, 0.875, 0.875, 0.875);
      const gridLines = [];
      const xTickCount = 10;
      const yTickCount = 10;

      // Vertical grid lines
      for (let i = 1; i < xTickCount; i++) {
        const x = -1 + (2 * i / xTickCount);
        gridLines.push(x, -1, x, 1);
      }

      // Horizontal grid lines
      for (let i = 1; i < yTickCount; i++) {
        const y = -1 + (2 * i / yTickCount);
        gridLines.push(-1, y, 1, y);
      }

      const gridBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gridLines), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(axisPositionLocation);
      gl.vertexAttribPointer(axisPositionLocation, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, gridLines.length / 2);

      // Draw gauge lines
      gl.uniform3f(axisColorLocation, 0.4, 0.4, 0.4);
      const gaugeLines = [];

      // X-axis gauge lines
      for (let i = 0; i <= xTickCount; i++) {
        const x = -1 + (2 * i / xTickCount);
        gaugeLines.push(x, -1, x, -1.05);
      }

      // Y-axis gauge lines
      for (let i = 0; i <= yTickCount; i++) {
        const y = -1 + (2 * i / yTickCount);
        gaugeLines.push(-1, y, -1.05, y);
      }

      const gaugeBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, gaugeBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gaugeLines), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(axisPositionLocation);
      gl.vertexAttribPointer(axisPositionLocation, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, gaugeLines.length / 2);

      // Draw data
      gl.useProgram(program);
      gl.uniform2f(scaleLocation, viewState.scale, viewState.scale);
      gl.uniform2f(offsetLocation, viewState.offsetX, viewState.offsetY);
      gl.uniform1f(pointSizeLocation, pointSize);

      // Draw each series
      series.forEach((s, seriesIndex) => {
        const points = downsample(s.x, s.y, method);
        const vertices = new Float32Array(points.flatMap(p => [
          ((p.x - minX) / (maxX - minX)) * 2 - 1,
          ((p.y - minY) / (maxY - minY)) * 2 - 1
        ]));

        // Create buffer
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        // Set up position attribute
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

        // Set color
        const color = colors[seriesIndex % colors.length];
        if (highlight && highlight.seriesIndex === seriesIndex && highlight.pointIndex < points.length) {
          // 하이라이트된 포인트인 경우 색상 반전
          gl.uniform3f(colorLocation, 1 - color[0], 1 - color[1], 1 - color[2]);
        } else {
          gl.uniform3fv(colorLocation, color);
        }

        // Draw based on chart type
        if (chartType === 'line') {
          gl.drawArrays(gl.LINE_STRIP, 0, points.length);
        } else {
          // For scatter plot, draw points
          gl.drawArrays(gl.POINTS, 0, points.length);
        }
      });

      // Draw axis labels using HTML overlay
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#000000';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('X', width / 2, height - 10);
        ctx.textAlign = 'center';
        ctx.save();
        ctx.translate(20, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('Y', 0, 0);
        ctx.restore();
        ctx.restore();
      }
    };

    // Initial draw
    draw();

    // Mouse wheel handler for zoom
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const mouseX = e.offsetX / width * 2 - 1;
      const mouseY = 1 - e.offsetY / height * 2;

      setViewState(prev => ({
        scale: Math.min(Math.max(prev.scale * delta, 0.1), 10),
        offsetX: prev.offsetX + (mouseX - prev.offsetX) * (1 - delta),
        offsetY: prev.offsetY + (mouseY - prev.offsetY) * (1 - delta)
      }));
    };

    // Mouse handlers for panning
    const handleMouseDown = (e: MouseEvent) => {
      setIsDragging(true);
      setLastMousePos({ x: e.clientX, y: e.clientY });
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = (e.clientX - lastMousePos.x) / width * 2;
      const dy = (e.clientY - lastMousePos.y) / height * 2;
      setViewState(prev => ({
        ...prev,
        offsetX: prev.offsetX + dx,
        offsetY: prev.offsetY - dy
      }));
      setLastMousePos({ x: e.clientX, y: e.clientY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    // Mouse click handler for point selection
    const handleClick = (e: MouseEvent) => {
      if (chartType !== 'scatter') return;

      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / width * 2 - 1;
      const y = 1 - (e.clientY - rect.top) / height * 2;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      series.forEach(s => {
        const points = downsample(s.x, s.y, method);
        points.forEach(p => {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        });
      });

      const padding = 0.1;
      const rangeX = maxX - minX;
      const rangeY = maxY - minY;
      minX -= rangeX * padding;
      maxX += rangeX * padding;
      minY -= rangeY * padding;
      maxY += rangeY * padding;

      let closestPoint: { seriesIndex: number; pointIndex: number; distance: number } | null = null;

      series.forEach((s, seriesIndex) => {
        const points = downsample(s.x, s.y, method);
        points.forEach((point, pointIndex) => {
          const pointX = ((point.x - minX) / (maxX - minX)) * 2 - 1;
          const pointY = ((point.y - minY) / (maxY - minY)) * 2 - 1;
          const distance = Math.sqrt(Math.pow(pointX - x, 2) + Math.pow(pointY - y, 2));
          
          if (distance <= pointSize / width * 2) {
            if (!closestPoint || distance < closestPoint.distance) {
              closestPoint = { seriesIndex, pointIndex, distance };
            }
          }
        });
      });

      if (closestPoint) {
        setHighlight(prev => 
          prev && prev.seriesIndex === closestPoint!.seriesIndex && prev.pointIndex === closestPoint!.pointIndex
            ? null
            : { seriesIndex: closestPoint.seriesIndex, pointIndex: closestPoint.pointIndex }
        );
      } else {
        setHighlight(null);
      }
    };

    // Add event listeners
    canvas.addEventListener('wheel', handleWheel);
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('click', handleClick);

    return () => {
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('click', handleClick);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteProgram(axisProgram);
      gl.deleteShader(axisVertexShader);
      gl.deleteShader(axisFragmentShader);
    };
  }, [series, width, height, method, viewState, isDragging, lastMousePos, chartType, pointSize, highlight]);

  return (
    <div style={{ position: 'relative', width, height }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#ffffff',
          cursor: isDragging ? 'grabbing' : chartType === 'scatter' ? 'pointer' : 'default'
        }}
      />
    </div>
  );
});

export default WebGLChart;
