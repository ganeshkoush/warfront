'use client';

/**
 * Reusable animation hooks. Every hook:
 *  - returns a ref you put on the element,
 *  - reads the live motion level (full / reduced / off) inside its effect, and
 *  - cleans up all GSAP tweens and ScrollTriggers it created when the component unmounts
 *    (gsap.context / gsap.matchMedia → revert()).
 *
 * Example:
 *   const ref = useScrollReveal<HTMLDivElement>({ selector: '.card', stagger: 0.1 });
 *   return <div ref={ref}>{cards.map(c => <div className="card" …/>)}</div>;
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getGsap, motionLevel, EASE } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { attachMagnetic, attachScramble, attachTilt } from './interactions';
import { useIdleEffect } from '@/lib/motion/idle';

/** Current effective motion level and render quality, for render-time decisions. */
export function useMotion() {
  const { motion: live, quality } = useExperience();
  // Until this component has hydrated, answer with the server's default ('full'). Sections that
  // hydrate late (inside Suspense) would otherwise render the visitor's reduced/off layout over
  // server HTML built for 'full', and React would throw the whole section away and rebuild it.
  const motion = useHydrated() ? live : 'full';
  return { motion, quality, full: motion === 'full', off: motion === 'off' };
}

const noSubscribe = () => () => {};
/** false while React hydrates this component, true afterwards (and on every client-only render). */
export function useHydrated() {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

/**
 * Fade/slide (and optionally clip) content in once when it scrolls into view.
 * `reduced` → a plain short fade; `off` → nothing, content is simply there.
 */
export function useScrollReveal<T extends HTMLElement>(
  opts: { selector?: string; y?: number; clip?: boolean; stagger?: number; start?: string } = {},
) {
  const ref = useRef<T>(null);
  const { motion } = useExperience();
  const { selector, y = 32, clip = false, stagger = 0.08, start = 'top 85%' } = opts;
  useIdleEffect(() => {
    const el = ref.current;
    const level = motionLevel();
    if (!el || level === 'off') return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      const targets = selector ? gsap.utils.toArray<HTMLElement>(selector, el) : [el];
      const from: gsap.TweenVars = { autoAlpha: 0 };
      if (level === 'full') {
        from.y = y;
        if (clip) from.clipPath = 'inset(0% 0% 100% 0%)';
      }
      gsap.from(targets, {
        ...from,
        duration: level === 'full' ? 1 : 0.4,
        ease: EASE,
        stagger,
        clearProps: 'transform,clipPath',
        scrollTrigger: { trigger: el, start, once: true },
      });
    }, el);
    return () => ctx.revert();
  }, [motion, selector, y, clip, stagger, start]);
  return ref;
}

/**
 * Pin a section and scrub a timeline with the scroll position.
 * `build(tl, el)` adds the tweens; the timeline's whole length maps onto the pinned distance.
 * Only runs with motion `full` and at/above `minWidth` — otherwise the section scrolls normally,
 * so it must read well un-pinned (that is the reduced-motion and mobile layout).
 *
 * Example:
 *   const ref = usePinnedSection<HTMLElement>((tl, el) => {
 *     tl.to(el.querySelector('.track'), { xPercent: -75, ease: 'none' });
 *   }, { end: '+=300%' });
 */
export function usePinnedSection<T extends HTMLElement>(
  build: (tl: gsap.core.Timeline, el: T) => void,
  opts: { end?: string | (() => string); scrub?: number | boolean; minWidth?: number; start?: string } = {},
) {
  const ref = useRef<T>(null);
  const { motion } = useExperience();
  const { end = '+=150%', scrub = 0.6, minWidth = 768, start = 'top top' } = opts;
  // useIdleEffect always runs the latest version of this callback, so `build` is never stale.
  useIdleEffect(() => {
    const el = ref.current;
    if (!el || motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    mm.add(`(min-width: ${minWidth}px)`, () => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start, end, scrub, pin: true, anticipatePin: 1, invalidateOnRefresh: true },
      });
      build(tl, el);
    });
    return () => mm.revert();
  }, [motion, end, scrub, minWidth, start]);
  return ref;
}

const fmtCache = new Map<number, Intl.NumberFormat>();
const fmt = (d: number) => {
  if (!fmtCache.has(d)) fmtCache.set(d, new Intl.NumberFormat('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }));
  return fmtCache.get(d)!;
};
export const formatCount = (v: number, decimals = 0, prefix = '', suffix = '') => `${prefix}${fmt(decimals).format(v)}${suffix}`;

/**
 * Number ticker: counts from 0 to `value` the first time the element enters the viewport.
 * Render the final text yourself (so it is correct without JavaScript and for search engines):
 *   const ref = useCountUp<HTMLSpanElement>(2.86, { decimals: 2, prefix: '$', suffix: ' TN' });
 *   <span ref={ref}>{formatCount(2.86, 2, '$', ' TN')}</span>
 */
export function useCountUp<T extends HTMLElement>(
  value: number,
  opts: { decimals?: number; prefix?: string; suffix?: string; duration?: number } = {},
) {
  const ref = useRef<T>(null);
  const { motion } = useExperience();
  const { decimals = 0, prefix = '', suffix = '', duration = 1.6 } = opts;
  useIdleEffect(() => {
    const el = ref.current;
    if (!el) return;
    const final = formatCount(value, decimals, prefix, suffix);
    el.textContent = final;
    if (motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    const state = { v: 0 };
    el.setAttribute('aria-label', final); // screen readers announce the real figure, not the ticking one
    el.textContent = formatCount(0, decimals, prefix, suffix);
    const ctx = gsap.context(() => {
      gsap.to(state, {
        v: value,
        duration,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = formatCount(state.v, decimals, prefix, suffix);
        },
        onComplete: () => {
          el.textContent = final;
        },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    }, el);
    return () => {
      ctx.revert();
      el.textContent = final;
      el.removeAttribute('aria-label');
    };
  }, [motion, value, decimals, prefix, suffix, duration]);
  return ref;
}

/** Magnetic hover: the element drifts towards the cursor. */
export function useMagnetic<T extends HTMLElement>(strength = 0.28) {
  const ref = useRef<T>(null);
  useEffect(() => (ref.current ? attachMagnetic(ref.current, strength) : undefined), [strength]);
  return ref;
}

/** 3D hover tilt for cards. */
export function useTilt<T extends HTMLElement>(deg = 5) {
  const ref = useRef<T>(null);
  useEffect(() => (ref.current ? attachTilt(ref.current, deg) : undefined), [deg]);
  return ref;
}

/** Scramble a short plain-text label on hover and/or when it first scrolls into view. */
export function useScramble<T extends HTMLElement>(on: 'hover' | 'view' | 'both' = 'both') {
  const ref = useRef<T>(null);
  useEffect(() => (ref.current ? attachScramble(ref.current, on) : undefined), [on]);
  return ref;
}
