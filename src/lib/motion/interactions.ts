'use client';

/**
 * Small, framework-free micro-interactions. Each `attach*` function wires one element and returns
 * a cleanup function. They are used two ways:
 *   1. through hooks (useMagnetic, useTilt, useScramble) on specific components, and
 *   2. through <Interactions/>, which attaches them on demand to any element marked with
 *      `.btn`, `data-magnetic`, `data-tilt` or `data-scramble` — no component changes needed.
 *
 * All of them only move things with transform (GPU-friendly, no layout shift) and do nothing
 * unless motion is `full` and the visitor has a fine pointer (mouse/trackpad).
 */
import { getGsap, motionLevel } from '@/lib/gsap';

export const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
const active = () => motionLevel() === 'full' && finePointer();

/** The element drifts a little towards the cursor, then springs back. */
export function attachMagnetic(el: HTMLElement, strength = 0.28): () => void {
  const { gsap } = getGsap();
  const toX = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
  const toY = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
  const move = (e: PointerEvent) => {
    if (!active()) return;
    const r = el.getBoundingClientRect();
    // Offset of the pointer from the centre, scaled down: 0.28 × half-width at most.
    toX((e.clientX - (r.left + r.width / 2)) * strength);
    toY((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const leave = () => {
    toX(0);
    toY(0);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  return () => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerleave', leave);
    gsap.set(el, { clearProps: 'x,y' });
  };
}

/** 3D hover tilt for cards (max `deg` degrees each way). */
export function attachTilt(el: HTMLElement, deg = 5): () => void {
  const { gsap } = getGsap();
  gsap.set(el, { transformPerspective: 900 });
  const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
  const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
  const move = (e: PointerEvent) => {
    if (!active()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5; // -0.5 … 0.5
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry(px * deg * 2);
    rx(-py * deg * 2);
  };
  const leave = () => {
    rx(0);
    ry(0);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  return () => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerleave', leave);
    gsap.set(el, { clearProps: 'transform' });
  };
}

const GLYPHS = '#/\\_=+*<>[]01ABCDEFKXZ';
const running = new WeakMap<HTMLElement, number>();

/**
 * Text scramble: characters resolve left to right from random glyphs into the final text.
 * Only used on short mono labels whose content is plain text, so nothing nested is lost.
 * Screen readers get the final text: the element keeps an aria-label while it scrambles.
 */
export function scramble(el: HTMLElement, duration = 600) {
  if (motionLevel() !== 'full') return;
  if (el.childElementCount > 0) return; // only plain-text labels
  const final = el.dataset.scrambleText ?? el.textContent ?? '';
  if (!final.trim()) return;
  el.dataset.scrambleText = final;
  cancelAnimationFrame(running.get(el) ?? 0);
  const hadLabel = el.hasAttribute('aria-label');
  if (!hadLabel) el.setAttribute('aria-label', final);
  const t0 = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    const fixed = Math.floor(p * final.length);
    let out = final.slice(0, fixed);
    for (let i = fixed; i < final.length; i++) {
      const c = final[i];
      out += c === ' ' || c === '·' || c === '—' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) running.set(el, requestAnimationFrame(step));
    else {
      el.textContent = final;
      if (!hadLabel) el.removeAttribute('aria-label');
    }
  };
  running.set(el, requestAnimationFrame(step));
}

export function attachScramble(el: HTMLElement, on: 'hover' | 'view' | 'both' = 'both'): () => void {
  const offs: (() => void)[] = [];
  if (on !== 'view') {
    const enter = () => finePointer() && scramble(el);
    el.addEventListener('pointerenter', enter);
    offs.push(() => el.removeEventListener('pointerenter', enter));
  }
  if (on !== 'hover') {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          scramble(el, 750);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    offs.push(() => io.disconnect());
  }
  return () => offs.forEach((f) => f());
}
