'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Mounts its children only when they come within `margin` of the viewport (and keeps them
 * mounted after). Use it for heavy, purely interactive widgets far down a long page, so their
 * JavaScript work never competes with the page loading. A placeholder of `minHeight` holds the
 * space meanwhile; the swap happens off-screen, so nothing visibly shifts.
 *
 *   <WhenNear minHeight={680}><WorldMap compactMode /></WhenNear>
 */
export function WhenNear({ children, minHeight, margin = '120% 0px', label = 'Loading…' }: { children: React.ReactNode; minHeight: number; margin?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  if (near) return <>{children}</>;
  return (
    <div ref={ref} style={{ minHeight }} className="grid place-items-center border border-dashed border-[var(--line)]">
      <p className="mono-sm text-steel">{label}</p>
    </div>
  );
}
