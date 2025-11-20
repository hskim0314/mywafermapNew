// src/components/CanvasChart.tsx
import React, { useRef, useEffect, useMemo, useState } from 'react';
import * as ds from '../utils/downsample';
import { useViewport } from '../hooks/useViewport';
import { downsample } from '../utils/downsample';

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

const CanvasChart = React.forwardRef<{ resetZoom: () => void }, Props>(({ series, width, height, method, chartType, pointSize }, ref) => {
  console.log('CanvasChart rendered with:', { method, dataPoints: series.reduce((acc, s) => acc + s.x.length, 0) });
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const matrix = useViewport(containerRef);
  const [highlight, setHighlight] = useState<{ seriesIndex: number; pointIndex: number } | null>(null);

  const resetZoom = () => {
    if (containerRef.current) {
      const svg = containerRef.current.querySelector('svg');
      if (svg) {
        svg.setAttribute('transform', 'translate(0,0) scale(1)');
      }
    }
  };

  React.useImperativeHandle(ref, () => ({
    resetZoom
  }));

  const [xs, ys] = useMemo(() => {
    const count = Math.round(width * matrix.transform.k);
    console.log('Downsampling data:', { original: series.reduce((acc, s) => acc + s.x.length, 0), target: count, method });
    if (method === 'lttb') {
      const result = ds.lttb(series[0].x, series[0].y, count);
      return [result.map(p => p.x), result.map(p => p.y)];
    }
    if (method === 'minmax') {
      const result = ds.minMaxSubsample(series[0].x, series[0].y, count);
      return [result.map(p => p.x), result.map(p => p.y)];
    }
    if (method === 'grid') {
      const result = ds.gridSubsample(series[0].x, series[0].y, Math.max(1, Math.floor(series[0].x.length / count)));
      return [result.map(p => p.x), result.map(p => p.y)];
    }
    return [series[0].x, series[0].y];
  }, [series, width, matrix.transform.k, method]);

  useEffect(() => {
    console.log('Drawing chart with points:', xs.length);
    const cvs = canvasRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d'); if (!ctx) return;

    // 캔버스 전체를 지우기 전에 transform 초기화
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // 그리기 전에 transform 설정
    ctx.setTransform(matrix.transform.k, 0, 0, matrix.transform.k, matrix.transform.x, matrix.transform.y);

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

    // Draw axes
    ctx.beginPath();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;

    // Draw x-axis
    ctx.moveTo(0, height);
    ctx.lineTo(width, height);
    
    // Draw y-axis
    ctx.moveTo(0, 0);
    ctx.lineTo(0, height);

    // Draw x-axis ticks and labels
    const xTickCount = 10;
    const xStep = width / xTickCount;
    for (let i = 0; i <= xTickCount; i++) {
      const x = i * xStep;
      const value = minX + (maxX - minX) * (i / xTickCount);
      
      // Draw tick
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.lineTo(x, height + 5);
      ctx.stroke();
      
      // Draw label
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.font = '10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(value.toFixed(1), x, height + 20);
      ctx.restore();

      // Draw gauge
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.moveTo(x, height + 25);
      ctx.lineTo(x, height + 30);
      ctx.strokeStyle = '#666666';
      ctx.stroke();
      ctx.restore();
    }

    // Draw y-axis ticks and labels
    const yTickCount = 10;
    const yStep = height / yTickCount;
    for (let i = 0; i <= yTickCount; i++) {
      const y = height - i * yStep;
      const value = minY + (maxY - minY) * (i / yTickCount);
      
      // Draw tick
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(-5, y);
      ctx.stroke();
      
      // Draw label
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.font = '10px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(value.toFixed(1), -10, y + 3);
      ctx.restore();

      // Draw gauge
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.moveTo(-15, y);
      ctx.lineTo(-20, y);
      ctx.strokeStyle = '#666666';
      ctx.stroke();
      ctx.restore();
    }

    // Draw axis labels
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000000';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('X', width / 2, height + 35);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(20, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Y', 0, 0);
    ctx.restore();
    ctx.restore();

    // Draw grid lines
    ctx.beginPath();
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 0.5;

    // Draw vertical grid lines
    for (let i = 1; i < xTickCount; i++) {
      const x = i * xStep;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }

    // Draw horizontal grid lines
    for (let i = 1; i < yTickCount; i++) {
      const y = i * yStep;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Reset stroke style for data
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;

    series.forEach((s, seriesIndex) => {
      const points = downsample(s.x, s.y, method);
      
      ctx.beginPath();
      const color = colors[seriesIndex % colors.length];
      ctx.strokeStyle = `rgb(${color[0] * 255}, ${color[1] * 255}, ${color[2] * 255})`;
      ctx.lineWidth = 2;

      if (chartType === 'line') {
        points.forEach((point, i) => {
          const x = ((point.x - minX) / (maxX - minX)) * width;
          const y = height - ((point.y - minY) / (maxY - minY)) * height;
          
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
      } else {
        points.forEach((point, i) => {
          const x = ((point.x - minX) / (maxX - minX)) * width;
          const y = height - ((point.y - minY) / (maxY - minY)) * height;
          ctx.beginPath();
          ctx.arc(x, y, pointSize, 0, Math.PI * 2);
          
          // 하이라이트된 포인트인 경우 색상 반전
          if (highlight && highlight.seriesIndex === seriesIndex && highlight.pointIndex === i) {
            ctx.fillStyle = `rgb(${255 - color[0] * 255}, ${255 - color[1] * 255}, ${255 - color[2] * 255})`;
          } else {
            ctx.fillStyle = `rgb(${color[0] * 255}, ${color[1] * 255}, ${color[2] * 255})`;
          }
          ctx.fill();
        });
      }

      ctx.stroke();
    });

    if (highlight != null) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const hx = xs[highlight.pointIndex] / xs[xs.length - 1] * width;
      const hy = height - (ys[highlight.pointIndex] - minY) / (maxY - minY) * height;
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, 2*Math.PI);
      ctx.fillStyle = 'orange';
      ctx.fill();
    }
  }, [series, width, height, method, matrix.transform.k, matrix.transform.x, matrix.transform.y, chartType, pointSize, highlight]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (chartType !== 'scatter') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - matrix.transform.x) / matrix.transform.k;
    const y = (e.clientY - rect.top - matrix.transform.y) / matrix.transform.k;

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
        const pointX = ((point.x - minX) / (maxX - minX)) * width;
        const pointY = height - ((point.y - minY) / (maxY - minY)) * height;
        const distance = Math.sqrt(Math.pow(pointX - x, 2) + Math.pow(pointY - y, 2));
        
        if (distance <= pointSize * 2) {
          if (!closestPoint || distance < closestPoint.distance) {
            closestPoint = { seriesIndex, pointIndex, distance };
          }
        }
      });
    });

    if (closestPoint) {
      const { seriesIndex, pointIndex } = closestPoint;
      setHighlight(prev => 
        prev && prev.seriesIndex === seriesIndex && prev.pointIndex === pointIndex
          ? null
          : { seriesIndex, pointIndex }
      );
    } else {
      setHighlight(null);
    }
  };

  return <div ref={containerRef} style={{position:'relative', width, height}}>
    <canvas ref={canvasRef} width={width} height={height}
      onClick={handleClick}
      style={{cursor: chartType === 'scatter' ? 'pointer' : 'default'}}
    />    
  </div>;
});

export default CanvasChart;
