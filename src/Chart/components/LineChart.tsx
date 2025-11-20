// src/components/LineChart.tsx
import React, { useState, useRef } from 'react';
import CanvasChart from './CanvasChart';
import WebGLChart from './WebGLChart';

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

const LineChart: React.FC<Props> = ({ series, width, height, method, chartType, pointSize }, ref) => {
  const [mode, setMode] = useState<'canvas' | 'webgl'>('canvas');
  const canvasRef = useRef<{ resetZoom: () => void } | null>(null);
  const webglRef = useRef<{ resetZoom: () => void } | null>(null);

  const resetZoom = () => {
    if (mode === 'canvas' && canvasRef.current) {
      canvasRef.current.resetZoom();
    } else if (mode === 'webgl' && webglRef.current) {
      webglRef.current.resetZoom();
    }
  };

  // resetZoom 함수를 외부에서 호출할 수 있도록 ref에 할당
  React.useImperativeHandle(ref, () => ({
    resetZoom
  }));

  return (
    <div style={{ position: 'relative', width, height }}>
      <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 1 }}>
        <button
          onClick={() => setMode(mode === 'canvas' ? 'webgl' : 'canvas')}
          style={{
            padding: '5px 10px',
            backgroundColor: '#f0f0f0',
            border: '1px solid #ccc',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          {mode === 'canvas' ? 'WebGL로 전환' : 'Canvas로 전환'}
        </button>
      </div>
      {mode === 'canvas' ? (
        <CanvasChart
          ref={canvasRef}
          series={series}
          width={width}
          height={height}
          method={method}
          chartType={chartType}
          pointSize={pointSize}
        />
      ) : (
        <WebGLChart
          ref={webglRef}
          series={series}
          width={width}
          height={height}
          method={method}
          chartType={chartType}
          pointSize={pointSize}
        />
      )}
    </div>
  );
};

export default React.forwardRef(LineChart);
