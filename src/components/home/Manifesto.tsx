'use client';

import { useLayoutEffect, useRef } from 'react';
import { getGsap, prefersReducedMotion } from '@/lib/gsap';

const TEXT =
  'For three thousand years, advantage in war has belonged to those who best understood the technology of their age — the chariot, the longbow, the rifle, the radar, the satellite. WARFRONT is a field guide to that evolution: what was built, why it mattered, and what the record actually shows.';

const EMPHASIS = new Set(['chariot,', 'longbow,', 'rifle,', 'radar,', 'satellite.']);

export function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(min-width: 768px)', () => {
        gsap.fromTo(
          '[data-word]',
          { opacity: 0.12 },
          {
            opacity: 1,
            stagger: 0.05,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top top', end: '+=140%', scrub: 0.6, pin: true },
          },
        );
      });
      mm.add('(max-width: 767px)', () => {
        gsap.fromTo(
          '[data-word]',
          { opacity: 0.15 },
          { opacity: 1, stagger: 0.04, ease: 'none', scrollTrigger: { trigger: el, start: 'top 75%', end: 'bottom 55%', scrub: 0.6 } },
        );
      });
    }, el);
    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <section ref={root} id="intro" className="relative flex min-h-[100svh] items-center bg-ink-0 py-24" aria-label="Introduction statement">
      <div className="wrap grid gap-10 md:grid-cols-12">
        <div className="md:col-span-3">
          <p className="mono text-steel">§ 00 — Preface</p>
          <p className="mono mt-3 text-sand">Read time: the length of a scroll</p>
        </div>
        <p className="font-display text-[clamp(30px,4.1vw,72px)] leading-[1.04] tracking-[-0.01em] text-paper md:col-span-9">
          {TEXT.split(' ').map((w, i) => (
            <span key={i} data-word className={EMPHASIS.has(w) ? 'italic text-signal' : undefined}>
              {w}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
