'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { useExperience } from '@/lib/experience/Experience';

type State = 'default' | 'nav' | 'interactive' | 'launch' | 'card' | 'drag' | 'text' | 'loading';

const fineQuery = '(hover: hover) and (pointer: fine)';
const subscribeFine = (cb: () => void) => {
  const m = window.matchMedia(fineQuery);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

const LABEL: Partial<Record<State, string>> = { nav: 'Go', interactive: 'Select', launch: 'Launch', card: 'View', drag: 'Drag', loading: 'Loading' };

/**
 * The WARFRONT reticle. Pointer-events none, never over text inputs (the native caret returns there),
 * absent on touch devices, and off entirely when the visitor disables it in settings.
 */
export function Cursor() {
  const { settings, reducedMotion } = useExperience();
  const fine = useSyncExternalStore(subscribeFine, () => window.matchMedia(fineQuery).matches, () => false);
  const enabled = fine && settings.cursor;
  const pathname = usePathname();

  const layer = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const pulseLayer = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>('default');
  const [text, setText] = useState('');
  const [loadingAt, setLoadingAt] = useState<string | null>(null);
  const loading = loadingAt !== null && loadingAt === pathname;

  useEffect(() => {
    document.documentElement.classList.toggle('wf-cursor', enabled);
    return () => document.documentElement.classList.remove('wf-cursor');
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const ringPos = { ...pos };
    const vel = { x: 0, y: 0 };
    let visible = false;
    let raf = 0;
    let cur: State = 'default';
    let light = false;

    /**
     * Light or dark under the pointer? The nearest surface decides: `.paper` sections (and anything
     * marked data-surface="light") are light; the ink panels — including dark panels inside paper
     * pages, like the games — are dark. Blending can't do this: the cursor sits in its own fixed
     * layer, which isolates mix-blend-mode from the page behind it.
     */
    const SURFACE = '.paper, .bg-ink-0, .bg-ink-1, .bg-ink-2, [data-surface]';
    const isLight = (t: Element | null) => {
      const s = t?.closest<HTMLElement>(SURFACE);
      if (!s) return false;
      if (s.dataset.surface) return s.dataset.surface === 'light';
      return s.classList.contains('paper');
    };

    const tick = () => {
      const k = reducedMotion ? 1 : 0.2;
      const dx = pos.x - ringPos.x, dy = pos.y - ringPos.y;
      ringPos.x += dx * k;
      ringPos.y += dy * k;
      vel.x = vel.x * 0.8 + dx * 0.2;
      vel.y = vel.y * 0.8 + dy * 0.2;
      // Cards lean the ring gently in the direction of travel.
      const lean = cur === 'card' && !reducedMotion ? 0.35 : 0;
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${ringPos.x + vel.x * lean}px, ${ringPos.y + vel.y * lean}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const show = (v: boolean) => {
      if (v === visible) return;
      visible = v;
      dot.current?.style.setProperty('opacity', v ? '1' : '0');
      ring.current?.style.setProperty('opacity', v ? '1' : '0');
    };

    const classify = (t: Element | null): { s: State; l: string } => {
      if (!t) return { s: 'default', l: '' };
      const textField = t.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, [contenteditable=true]');
      if (textField) return { s: 'text', l: '' };
      const tagged = t.closest<HTMLElement>('[data-cursor]');
      const custom = tagged?.dataset.cursorLabel ?? '';
      if (tagged) {
        const s = tagged.dataset.cursor as State;
        return { s, l: custom || LABEL[s] || '' };
      }
      const nav = t.closest('header nav a, header nav button, footer a');
      if (nav) return { s: 'nav', l: '' };
      const inter = t.closest('a, button, select, summary, label, [role=button], [role=option], [role=tab], input[type=range], input[type=checkbox]');
      if (inter) return { s: 'interactive', l: (inter as HTMLElement).dataset?.cursorLabel ?? '' };
      return { s: 'default', l: '' };
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return show(false);
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible) {
        ringPos.x = pos.x;
        ringPos.y = pos.y;
      }
      show(true);
      const l2 = isLight(e.target as Element);
      if (l2 !== light) {
        light = l2;
        layer.current?.toggleAttribute('data-light', light);
      }
      const { s, l } = classify(e.target as Element);
      if (s !== cur) {
        cur = s;
        setState(s);
      }
      setText(l);
    };
    const onLeave = () => show(false);
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !pulseLayer.current) return;
      const p = document.createElement('span');
      p.className = 'wf-pulse';
      p.style.left = `${e.clientX}px`;
      p.style.top = `${e.clientY}px`;
      const mark = document.createElement('span');
      mark.className = 'wf-mark mono-sm';
      mark.textContent = `${Math.round(e.clientX)}·${Math.round(e.clientY)}`;
      mark.style.left = `${e.clientX + 14}px`;
      mark.style.top = `${e.clientY - 22}px`;
      pulseLayer.current.append(p, mark);
      window.setTimeout(() => {
        p.remove();
        mark.remove();
      }, 700);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
      const url = new URL(a.href, location.href);
      if (url.origin === location.origin && url.pathname !== location.pathname) setLoadingAt(location.pathname);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('click', onClick, true);
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('click', onClick, true);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, reducedMotion]);

  if (!enabled) return null;
  const shown: State = loading ? 'loading' : state;
  const lbl = loading ? 'Loading' : text;

  return (
    <div ref={layer} aria-hidden="true" className="wf-layer pointer-events-none fixed inset-0 z-[120]">
      <div ref={ring} className="wf-ring" data-state={shown} style={{ opacity: 0 }}>
        <svg viewBox="0 0 80 80" className="wf-ring-svg">
          <circle cx="40" cy="40" r="38" className="wf-ring-circle" pathLength="1" />
          <g className="wf-ticks">
            {[0, 90, 180, 270].map((a) => (
              <line key={a} x1="40" y1="0" x2="40" y2="7" transform={`rotate(${a} 40 40)`} />
            ))}
          </g>
          <circle cx="40" cy="40" r="34" className="wf-progress" pathLength="1" />
        </svg>
        {lbl && (
          <span ref={label} className="wf-label mono-sm">
            {lbl}
          </span>
        )}
      </div>
      <div ref={dot} className="wf-dot" data-state={shown} style={{ opacity: 0 }} />
      <div ref={pulseLayer} />
    </div>
  );
}
