import React, { useState, useEffect, useRef } from 'react';

/**
 * 오버레이 관리 훅 (툴팁, 하이라이트용)
 */
export function useVirtualDomOverlay(containerRef: React.RefObject<HTMLElement>) {
  const [overlay, setOverlay] = useState<{
    x: number;
    y: number;
    content: React.ReactNode;
  } | null>(null);

  const timeoutRef = useRef<number | null>(null);

  const showOverlay = (x: number, y: number, content: React.ReactNode, duration = 2000) => {
    setOverlay({ x, y, content });
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setOverlay(null), duration);
  };

  const hideOverlay = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOverlay(null);
  };

  const OverlayPortal = () => {
    if (!overlay || !containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();

    return (
      <div
        style={{
          position: 'absolute',
          top: overlay.y + rect.top,
          left: overlay.x + rect.left,
          backgroundColor: 'rgba(0,0,0,0.75)',
          color: 'white',
          padding: '6px 10px',
          borderRadius: 4,
          fontSize: '13px',
          pointerEvents: 'none',
          transform: 'translate(-50%, -100%)',
          whiteSpace: 'nowrap',
          zIndex: 9999,
        }}
      >
        {overlay.content}
      </div>
    );
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return { showOverlay, hideOverlay, OverlayPortal };
}
