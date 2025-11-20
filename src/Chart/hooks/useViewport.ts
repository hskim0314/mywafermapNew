import { useEffect, useRef, useState } from 'react';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, ZoomTransform } from 'd3-zoom';

export interface Viewport {
  scale: number;
  translateX: number;
  translateY: number;
  transform: ZoomTransform;
}

export function useViewport(containerRef: React.RefObject<HTMLElement>) {
  const [viewport, setViewport] = useState<Viewport>({
    scale: 1,
    translateX: 0,
    translateY: 0,
    transform: zoomIdentity,
  });

  const zoomRef = useRef<ReturnType<typeof zoom>>();

  useEffect(() => {
    if (!containerRef.current) return;

    const sel = select(containerRef.current);
    const z = zoom()
      .scaleExtent([0.1, 100])
      .on('zoom', (event) => {
        const t = event.transform;
        setViewport({
          scale: t.k,
          translateX: t.x,
          translateY: t.y,
          transform: t,
        });
      });

    zoomRef.current = z;
    sel.call(z as any); // type workaround
    return () => {
      sel.on('.zoom', null); // clean up
    };
  }, [containerRef]);

  return viewport;
}