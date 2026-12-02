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

/** Size of the idle bracket box around the pointer, and padding when it locks onto an element. */
const IDLE = 26;
const PAD = 7;

/**
 * The WARFRONT targeting reticle: a precise crosshair at the pointer and four corner brackets that
 * follow it smoothly and "lock on" to whatever interactive element is under it (links, buttons,
 * cards), framing it. Pointer-events none, hidden over text inputs (the native caret returns there),
 * absent on touch devices, and off entirely when the visitor disables it in settings.
 */
export function Cursor() {
  const { settings, reducedMotion } = useExperience();
  const fine = useSyncExternalStore(subscribeFine, () => window.matchMedia(fineQuery).matches, () => false);
  const enabled = fine && settings.cursor;
  const pathname = usePathname();

  const layer = useRef<HTMLDivElement>(null);
  const cross = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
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
    // the bracket box: centre and size, eased towards its target every frame
    const b = { x: pos.x, y: pos.y, w: IDLE, h: IDLE };
    let target: HTMLElement | null = null;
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
      // Where the brackets want to be: framing the locked element, or a small box around the pointer.
      let tx = pos.x, ty = pos.y, tw = IDLE, th = IDLE;
      if (target && target.isConnected) {
        const r = target.getBoundingClientRect();
        // Lock only onto elements of a sensible size; very large ones just get a bigger idle box.
        if (r.width > 0 && r.width < innerWidth * 0.7 && r.height < innerHeight * 0.6) {
          tx = r.left + r.width / 2;
          ty = r.top + r.height / 2;
          tw = r.width + PAD * 2;
          th = r.height + PAD * 2;
        } else {
          tw = th = IDLE * 1.6;
        }
      }
      const k = reducedMotion ? 1 : 0.22;
      b.x += (tx - b.x) * k;
      b.y += (ty - b.y) * k;
      b.w += (tw - b.w) * k;
      b.h += (th - b.h) * k;
      if (cross.current) cross.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (box.current) {
        box.current.style.transform = `translate3d(${b.x - b.w / 2}px, ${b.y - b.h / 2}px, 0)`;
        box.current.style.width = `${b.w}px`;
        box.current.style.height = `${b.h}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const show = (v: boolean) => {
      if (v === visible) return;
      visible = v;
      cross.current?.style.setProperty('opacity', v ? '1' : '0');
      box.current?.style.setProperty('opacity', v ? '1' : '0');
    };

    const classify = (t: Element | null): { s: State; l: string; el: HTMLElement | null } => {
      if (!t) return { s: 'default', l: '', el: null };
      const textField = t.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, [contenteditable=true]');
      if (textField) return { s: 'text', l: '', el: null };
      const tagged = t.closest<HTMLElement>('[data-cursor]');
      if (tagged) {
        const s = tagged.dataset.cursor as State;
        return { s, l: tagged.dataset.cursorLabel || LABEL[s] || '', el: tagged };
      }
      const nav = t.closest<HTMLElement>('header nav a, header nav button, footer a');
      if (nav) return { s: 'nav', l: '', el: nav };
      const inter = t.closest<HTMLElement>('a, button, select, summary, label, [role=button], [role=option], [role=tab], input[type=range], input[type=checkbox]');
      if (inter) return { s: 'interactive', l: inter.dataset?.cursorLabel ?? '', el: inter };
      return { s: 'default', l: '', el: null };
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return show(false);
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible) {
        b.x = pos.x;
        b.y = pos.y;
      }
      show(true);
      const l2 = isLight(e.target as Element);
      if (l2 !== light) {
        light = l2;
        layer.current?.toggleAttribute('data-light', light);
      }
      const { s, l, el } = classify(e.target as Element);
      target = el;
      if (s !== cur) {
        cur = s;
        setState(s);
      }
      setText(l);
    };
    const onLeave = () => show(false);
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !pulseLayer.current) return;
      box.current?.classList.add('is-pressed');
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
    const onUp = () => box.current?.classList.remove('is-pressed');
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
      const url = new URL(a.href, location.href);
      if (url.origin === location.origin && url.pathname !== location.pathname) setLoadingAt(location.pathname);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('click', onClick, true);
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('click', onClick, true);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, reducedMotion]);

  if (!enabled) return null;
  const shown: State = loading ? 'loading' : state;
  const locked = shown !== 'default' && shown !== 'text' && shown !== 'loading';
  const lbl = loading ? 'Loading' : text;

  return (
    <div ref={layer} aria-hidden="true" className="wf-layer pointer-events-none fixed inset-0 z-[120]">
      <div ref={box} className="wf-box" data-state={shown} data-locked={locked || undefined} style={{ opacity: 0 }}>
        <span className="wf-c wf-c-tl" />
        <span className="wf-c wf-c-tr" />
        <span className="wf-c wf-c-bl" />
        <span className="wf-c wf-c-br" />
        {(locked || loading) && (
          <span className="wf-tag mono-sm">
            <span className="wf-tag-dot" />
            {loading ? 'Loading' : lbl || 'Target'}
          </span>
        )}
      </div>
      <div ref={cross} className="wf-cross" data-state={shown} data-locked={locked || undefined} style={{ opacity: 0 }}>
        <svg viewBox="-12 -12 24 24" width="24" height="24">
          <path d="M-11 0h7M4 0h7M0 -11v7M0 4v7" />
          <circle r="1.1" />
        </svg>
      </div>
      <div ref={pulseLayer} />
    </div>
  );
}
