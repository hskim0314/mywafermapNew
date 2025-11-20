import React, { useRef, useEffect, useState } from 'react';
import { ChartProps } from '../types/types';
import { getBounds } from '../utils/utils';

const CanvasLineChart: React.FC<ChartProps> = ({ x, y, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [viewport, setViewport] = useState({ offsetX: 0, offsetY: 0, scale: 1 });
  const [highlightIdx, setHighlightIdx] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { min: minX, max: maxX } = getBounds(x);
    const { min: minY, max: maxY } = getBounds(y);

    const scaleX = (val: number) =>
      (val - minX) / (maxX - minX) * width * viewport.scale + viewport.offsetX;
    const scaleY = (val: number) =>
      height - (val - minY) / (maxY - minY) * height * viewport.scale + viewport.offsetY;

    ctx.clearRect(0, 0, width, height);

    ctx.beginPath();
    ctx.moveTo(scaleX(x[0]), scaleY(y[0]));
    for (let i = 1; i < x.length; i++) {
      ctx.lineTo(scaleX(x[i]), scaleY(y[i]));
    }
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    if (highlightIdx !== null) {
      ctx.beginPath();
      const hx = scaleX(x[highlightIdx]);
      const hy = scaleY(y[highlightIdx]);
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'orange';
      ctx.fill();
    }
  }, [x, y, width, height, viewport, highlightIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let isDragging = false;
    let lastX = 0, lastY = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      setViewport(v => ({
        ...v,
        offsetX: v.offsetX + (e.clientX - lastX),
        offsetY: v.offsetY + (e.clientY - lastY),
      }));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMouseUp = (e: MouseEvent) => {
      isDragging = false;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // highlight nearest point
      const { min: minX, max: maxX } = getBounds(x);
      const { min: minY, max: maxY } = getBounds(y);
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < x.length; i++) {
        const sx = (x[i] - minX) / (maxX - minX) * width * viewport.scale + viewport.offsetX;
        const sy = height - (y[i] - minY) / (maxY - minY) * height * viewport.scale + viewport.offsetY;
        const d = (sx - mx) ** 2 + (sy - my) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      setHighlightIdx(bestIdx);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setViewport(v => ({
        ...v,
        scale: Math.max(0.1, v.scale - e.deltaY * 0.001 * v.scale),
      }));
    };

    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel);
    return () => {
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [x, y, width, height, viewport.scale]);

  return <canvas ref={canvasRef} width={width} height={height} />;
};
export default CanvasLineChart;
