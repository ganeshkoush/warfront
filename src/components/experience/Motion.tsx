'use client';

/**
 * Site-wide motion layer, mounted once in the root layout:
 *  - <SmoothScroll/>     Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync
 *  - <ScrollProgress/>   thin red reading-progress bar at the top of the viewport
 *  - <Interactions/>     magnetic buttons, card tilt and label scramble, attached on demand
 *  - <MotionBoundary/>   remounts the page when the visitor changes the Motion setting, so every
 *                        animation is rebuilt for the new level
 */
import { Fragment, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { attachMagnetic, attachScramble, attachTilt } from '@/lib/motion/interactions';
import { setLenis } from '@/lib/motion/lenis';

export function SmoothScroll() {
  const { motion } = useExperience();
  const pathname = usePathname();

  useEffect(() => {
    const { gsap, ScrollTrigger } = getGsap();

    // Positions of pinned sections go stale when images/fonts load and the page grows.
    // Watch the page height and refresh ScrollTrigger (debounced) when it changes.
    let t = 0;
    let lastH = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      window.clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 450); // debounced: images keep loading for a while
    });
    ro.observe(document.body);

    if (motionLevel() !== 'full') {
      return () => {
        ro.disconnect();
        window.clearTimeout(t);
      };
    }

    // Lenis eases the wheel; touch scrolling stays native (syncTouch is off by default).
    const lenis = new Lenis({
      lerp: 0.11,
      anchors: { offset: -80 }, // in-page #links glide too, clearing the fixed nav
      allowNestedScroll: true, // menus, dossiers and tables with their own scrollbars still scroll
      stopInertiaOnNavigate: true,
      autoRaf: false,
    });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000); // GSAP ticker time is in seconds
    gsap.ticker.add(tick);
    setLenis(lenis);

    return () => {
      ro.disconnect();
      window.clearTimeout(t);
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [motion]);

  // A new page (client navigation): anything pinned on the old page is gone, so recompute every
  // trigger. Skipped on the first load, where ScrollTrigger already refreshes on the load event.
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    const id = window.setTimeout(() => getGsap().ScrollTrigger.refresh(), 100);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
}

export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement;
      const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px]" aria-hidden="true">
      <div ref={bar} className="h-full origin-left bg-signal" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}

const MAGNETIC = '.btn, [data-magnetic]';
const TILT = '[data-tilt]';
const SCRAMBLE = '[data-scramble]';

export function Interactions() {
  const pathname = usePathname();
  const { motion } = useExperience();

  // Hover-driven effects attach lazily the first time the pointer reaches an element,
  // so components only need a class or data attribute.
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    const seen = new WeakSet<Element>();
    const over = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest) return;
      for (const [sel, attach] of [
        [MAGNETIC, (el: HTMLElement) => attachMagnetic(el, Number(el.dataset.magnetic) || 0.25)],
        [TILT, (el: HTMLElement) => attachTilt(el, Number(el.dataset.tilt) || 4)],
      ] as const) {
        const el = target.closest<HTMLElement>(sel);
        if (el && !seen.has(el)) {
          seen.add(el);
          cleanups.push(attach(el));
        }
      }
    };
    document.addEventListener('pointerover', over, { passive: true });
    return () => {
      document.removeEventListener('pointerover', over);
      cleanups.forEach((f) => f());
    };
  }, [motion]);

  // Scramble labels on this page when they first come into view (and on hover).
  useEffect(() => {
    if (motionLevel() !== 'full') return;
    const t = window.setTimeout(() => {
      offs.push(...Array.from(document.querySelectorAll<HTMLElement>(SCRAMBLE)).map((el) => attachScramble(el, (el.dataset.scramble as 'hover' | 'view' | 'both') || 'both')));
    }, 300);
    const offs: (() => void)[] = [];
    return () => {
      window.clearTimeout(t);
      offs.forEach((f) => f());
    };
  }, [pathname, motion]);

  return null;
}

export function MotionBoundary({ children }: { children: React.ReactNode }) {
  const { motionGen } = useExperience();
  // A new key throws away and rebuilds the page's components, so their animations are recreated
  // for the new motion level. Scroll position is kept by the browser.
  return <Fragment key={motionGen}>{children}</Fragment>;
}

