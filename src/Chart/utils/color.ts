
export function encodeIndexToColor(index: number): [number, number, number] {
  return [(index >> 16) & 0xff, (index >> 8) & 0xff, index & 0xff];
}
export function decodeColorToIndex(r: number, g: number, b: number): number {
  return (r << 16) | (g << 8) | b;
}
