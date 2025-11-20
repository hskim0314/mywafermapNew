export interface ChartProps {
  x: number[];
  y: number[];
  width: number;
  height: number;
  mode: 'canvas' | 'webgl';
}