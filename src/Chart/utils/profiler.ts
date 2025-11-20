export function logMemory(tag = '') {
  if ((performance as any).memory) {
    const used = (performance as any).memory.usedJSHeapSize / 1024 / 1024;
    console.log(`[MEMORY ${tag}]: ${used.toFixed(2)} MB`);
  } else {
    console.warn('Memory profiling not supported');
  }
}
