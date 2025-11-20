interface Point {
  x: number;
  y: number;
}

export function lttb(x: number[], y: number[], count: number): Point[] {
  if (count >= x.length) {
    return x.map((xi, i) => ({ x: xi, y: y[i] }));
  }

  const result: Point[] = [];
  const bucketSize = (x.length - 2) / (count - 2);
  let a = 0;
  result.push({ x: x[0], y: y[0] });

  for (let i = 0; i < count - 2; i++) {
    const bucketStart = Math.floor((i + 1) * bucketSize) + 1;
    const bucketEnd = Math.floor((i + 2) * bucketSize) + 1;
    const bucketLength = bucketEnd - bucketStart;

    let maxArea = -1;
    let maxIndex = bucketStart;

    for (let j = bucketStart; j < bucketEnd; j++) {
      const area = Math.abs(
        (x[a] - x[j]) * (y[j] - y[bucketEnd]) -
        (x[j] - x[bucketEnd]) * (y[a] - y[j])
      );
      if (area > maxArea) {
        maxArea = area;
        maxIndex = j;
      }
    }

    result.push({ x: x[maxIndex], y: y[maxIndex] });
    a = maxIndex;
  }

  result.push({ x: x[x.length - 1], y: y[y.length - 1] });
  return result;
}

export function minMaxSubsample(x: number[], y: number[], count: number): Point[] {
  if (count >= x.length) {
    return x.map((xi, i) => ({ x: xi, y: y[i] }));
  }

  const result: Point[] = [];
  const bucketSize = Math.ceil(x.length / count);

  for (let i = 0; i < x.length; i += bucketSize) {
    const bucketEnd = Math.min(i + bucketSize, x.length);
    let minY = Infinity;
    let maxY = -Infinity;
    let minIndex = i;
    let maxIndex = i;

    for (let j = i; j < bucketEnd; j++) {
      if (y[j] < minY) {
        minY = y[j];
        minIndex = j;
      }
      if (y[j] > maxY) {
        maxY = y[j];
        maxIndex = j;
      }
    }

    if (minIndex !== maxIndex) {
      result.push({ x: x[minIndex], y: y[minIndex] });
      result.push({ x: x[maxIndex], y: y[maxIndex] });
    } else {
      result.push({ x: x[minIndex], y: y[minIndex] });
    }
  }

  return result;
}

export function gridSubsample(x: number[], y: number[], gridSize: number): Point[] {
  const result: Point[] = [];
  const grid: { [key: string]: Point } = {};

  for (let i = 0; i < x.length; i++) {
    const gridX = Math.floor(x[i] / gridSize);
    const gridY = Math.floor(y[i] / gridSize);
    const key = `${gridX},${gridY}`;

    if (!grid[key]) {
      grid[key] = { x: x[i], y: y[i] };
    }
  }

  return Object.values(grid);
}

export function downsample(x: number[], y: number[], method: 'none' | 'lttb' | 'minmax' | 'grid'): Point[] {
  if (method === 'none') {
    return x.map((xi, i) => ({ x: xi, y: y[i] }));
  }

  const count = Math.max(2, Math.floor(x.length * 0.1));
  const gridSize = Math.max(1, Math.floor(x.length / count));

  switch (method) {
    case 'lttb':
      return lttb(x, y, count);
    case 'minmax':
      return minMaxSubsample(x, y, count);
    case 'grid':
      return gridSubsample(x, y, gridSize);
    default:
      return x.map((xi, i) => ({ x: xi, y: y[i] }));
  }
}
