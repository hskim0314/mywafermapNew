export function getBounds(arr: number[]) {
  let min = Infinity, max = -Infinity;
  arr.forEach(v => { if (v < min) min = v; if (v > max) max = v; });
  return { min, max };
}