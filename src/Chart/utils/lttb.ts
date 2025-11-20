// utils/lttb.ts
export function lttb(x: number[], y: number[], threshold: number): [number[], number[]] {
  const n = x.length;
  if (threshold >= n || threshold === 0) return [x, y];

  const sampledX: number[] = [];
  const sampledY: number[] = [];

  const bucketSize = (n - 2) / (threshold - 2);

  let a = 0;
  sampledX.push(x[a]);
  sampledY.push(y[a]);

  for (let i = 0; i < threshold - 2; i++) {
    const rangeStart = Math.floor((i + 1) * bucketSize) + 1;
    const rangeEnd = Math.floor((i + 2) * bucketSize) + 1;
    const range = x.slice(rangeStart, Math.min(rangeEnd, n));

    let avgX = 0, avgY = 0;
    for (let j = rangeStart; j < rangeEnd && j < n; j++) {
      avgX += x[j];
      avgY += y[j];
    }
    const rangeLength = rangeEnd - rangeStart;
    avgX /= rangeLength;
    avgY /= rangeLength;

    let maxArea = -1;
    let nextA = rangeStart;
    for (let j = rangeStart; j < rangeEnd && j < n; j++) {
      const area = Math.abs(
        (x[a] - avgX) * (y[j] - y[a]) - (x[a] - x[j]) * (avgY - y[a])
      );
      if (area > maxArea) {
        maxArea = area;
        nextA = j;
      }
    }

    sampledX.push(x[nextA]);
    sampledY.push(y[nextA]);
    a = nextA;
  }

  sampledX.push(x[n - 1]);
  sampledY.push(y[n - 1]);

  return [sampledX, sampledY];
}
