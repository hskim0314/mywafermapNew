import React, { useState, useRef } from 'react';
import LineChart from './Chart/components/LineChart';

interface Series {
  x: number[];
  y: number[];
}

const ChartTest: React.FC = () => {
  const [selectedChart, setSelectedChart] = useState<'canvas' | 'webgl'>('canvas');
  const chartRefs = useRef<{ [key: string]: { resetZoom: () => void } | null }>({});

  const data: Series = {
    x: Array.from({ length: 100000 }, (_, i) => i),
    y: Array.from({ length: 100000 }, (_, i) => Math.sin(i * 0.01) + Math.random() * 0.1)
  };

  const resetZoom = () => {
    if (chartRefs.current) {
      const currentChart = chartRefs.current[selectedChart];
      if (currentChart) {
        currentChart.resetZoom();
      }
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ marginBottom: '20px' }}>
        <button 
          onClick={() => setSelectedChart('canvas')}
          style={{ 
            marginRight: '10px',
            backgroundColor: selectedChart === 'canvas' ? '#4CAF50' : '#f0f0f0',
            color: selectedChart === 'canvas' ? 'white' : 'black',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Canvas 차트
        </button>
        <button 
          onClick={() => setSelectedChart('webgl')}
          style={{ 
            backgroundColor: selectedChart === 'webgl' ? '#4CAF50' : '#f0f0f0',
            color: selectedChart === 'webgl' ? 'white' : 'black',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          WebGL 차트
        </button>
        <button 
          onClick={resetZoom}
          style={{ 
            marginLeft: '10px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          줌 초기화
        </button>
      </div>
      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ flex: 1 }}>
          <h3>원본 데이터 ({data.x.length} 포인트)</h3>
          <LineChart
            series={[data]}
            width={600}
            height={400}
            method={selectedChart === 'canvas' ? 'none' : 'none'}
            chartType="scatter"
            pointSize={2}
            ref={(ref: { resetZoom: () => void } | null) => chartRefs.current[selectedChart] = ref}
          />
        </div>
      </div>
    </div>
  );
};

export default ChartTest; 