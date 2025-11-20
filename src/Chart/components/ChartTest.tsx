import React, { useState, useEffect, useRef } from "react";
import LineChart from "./LineChart";

const ChartTest: React.FC = () => {
  const [chartCount, setChartCount] = useState(1);
  const [seriesCount, setSeriesCount] = useState(1);
  const [dataSize, setDataSize] = useState(1_000_000);
  const [method, setMethod] = useState<'none' | 'lttb' | 'minmax' | 'grid'>('lttb');
  const [chartType, setChartType] = useState<'line' | 'scatter'>('line');
  const [pointSize, setPointSize] = useState(3);
  const [charts, setCharts] = useState<{ series: { x: number[], y: number[] }[] }[]>([]);
  const chartRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const generateCharts = () => {
      const newCharts = Array.from({ length: chartCount }, () => {
        const series = Array.from({ length: seriesCount }, (_, seriesIndex) => {
          const x = Array.from({ length: dataSize }, (_, i) => i);
          const y = x.map((v) => 
            Math.sin(v * 0.0002 + seriesIndex * 0.5) + Math.random() * 0.1
          );
          return { x, y };
        });
        return { series };
      });
      setCharts(newCharts);
    };

    generateCharts();
  }, [chartCount, seriesCount, dataSize]);

  const resetZoom = () => {
    chartRefs.current.forEach((ref) => {
      if (ref) {
        const svg = ref.querySelector('svg');
        if (svg) {
          svg.setAttribute('transform', 'translate(0,0) scale(1)');
        }
      }
    });
  };

  return (
    <div style={{ padding: '20px', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '20px', display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, fontSize: '24px' }}>차트 테스트</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label htmlFor="chartCount">차트 수:</label>
          <input
            id="chartCount"
            type="number"
            min="1"
            max="4"
            value={chartCount}
            onChange={(e) => setChartCount(Math.min(4, Math.max(1, parseInt(e.target.value) || 1)))}
            style={{
              width: '100px',
              padding: '5px',
              fontSize: '14px',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label htmlFor="seriesCount">시리즈 수:</label>
          <input
            id="seriesCount"
            type="number"
            min="1"
            max="10"
            value={seriesCount}
            onChange={(e) => setSeriesCount(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
            style={{
              width: '100px',
              padding: '5px',
              fontSize: '14px',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label htmlFor="dataSize">데이터 크기:</label>
          <input
            id="dataSize"
            type="number"
            min="1000"
            max="10_000_000"
            step="1000"
            value={dataSize}
            onChange={(e) => setDataSize(Math.min(10_000_000, Math.max(1000, parseInt(e.target.value) || 1000)))}
            style={{
              width: '150px',
              padding: '5px',
              fontSize: '14px',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label htmlFor="method">다운샘플링 방법:</label>
          <select
            id="method"
            value={method}
            onChange={(e) => setMethod(e.target.value as any)}
            style={{
              width: '150px',
              padding: '5px',
              fontSize: '14px',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          >
            <option value="none">없음</option>
            <option value="lttb">LTTB</option>
            <option value="minmax">MinMax</option>
            <option value="grid">Grid</option>
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label htmlFor="chartType">차트 타입:</label>
          <select
            id="chartType"
            value={chartType}
            onChange={(e) => setChartType(e.target.value as 'line' | 'scatter')}
            style={{
              width: '150px',
              padding: '5px',
              fontSize: '14px',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          >
            <option value="line">라인</option>
            <option value="scatter">스캐터</option>
          </select>
        </div>
        {chartType === 'scatter' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label>점 크기 (1-10):</label>
            <input
              type="range"
              min="1"
              max="10"
              value={pointSize}
              onChange={(e) => setPointSize(parseInt(e.target.value))}
              style={{ width: '100px' }}
            />
            <span>{pointSize}</span>
          </div>
        )}
        <button
          onClick={resetZoom}
          style={{
            padding: '5px 10px',
            backgroundColor: '#f0f0f0',
            border: '1px solid #ccc',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          줌 초기화
        </button>
      </div>
      <div style={{ 
        flex: 1, 
        display: 'grid', 
        gridTemplateColumns: chartCount === 1 ? '1fr' : chartCount === 2 ? '1fr 1fr' : '1fr 1fr 1fr 1fr',
        gap: '20px',
        height: 'calc(100vh - 100px)'
      }}>
        {charts.map((chart, index) => {
          const chartWidth = chartCount === 1 
            ? window.innerWidth - 40 
            : chartCount === 2 
              ? (window.innerWidth - 60) / 2 
              : (window.innerWidth - 80) / 2;
          
          const chartHeight = chartCount <= 2 
            ? window.innerHeight - 120 
            : (window.innerHeight - 140) / 2;

          return (
            <div 
              key={index} 
              ref={el => chartRefs.current[index] = el}
              style={{ 
                position: 'relative',
                width: '100%', 
                height: '100%',
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <LineChart 
                series={chart.series}
                width={chartWidth}
                height={chartHeight}
                method={method}
                chartType={chartType}
                pointSize={pointSize}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ChartTest;
