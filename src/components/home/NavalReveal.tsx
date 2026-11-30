'use client';

import { useRef } from 'react';
import { Plate, Credit } from '@/components/ui/Plate';
import { getGsap, prefersReducedMotion } from '@/lib/gsap';
import { useIdleEffect } from '@/lib/motion/idle';

/** Signature moment: a narrow letterbox window onto a night carrier deck expands to full-bleed. */
export function NavalReveal() {
  const root = useRef<HTMLDivElement>(null);
  useIdleEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) {
        gsap.set('[data-window]', { clipPath: 'inset(0% 0% 0% 0%)' });
        gsap.set('[data-naval-title]', { opacity: 0 });
        gsap.set('[data-naval-after]', { opacity: 1 });
        return;
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: 'top top', end: '+=120%', scrub: 0.8, pin: true },
      });
      tl.fromTo('[data-window]', { clipPath: 'inset(34% 30% 34% 30%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' }, 0)
        .fromTo('[data-window-img]', { scale: 1.35 }, { scale: 1, ease: 'power2.inOut' }, 0)
        .fromTo('[data-naval-title]', { yPercent: 0, opacity: 1 }, { yPercent: -40, opacity: 0, ease: 'power1.in' }, 0)
        .fromTo('[data-naval-after]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'power2.out' }, 0.55);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative h-[100svh] overflow-hidden bg-ink-0">
      <div data-window className="absolute inset-0" style={{ clipPath: 'inset(34% 30% 34% 30%)' }}>
        <div data-window-img className="absolute inset-0">
          <Plate id="carrier-night" alt="Aircraft readied for launch on the bow catapults of USS Ronald Reagan during night flight operations" sizes="100vw" className="h-full w-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink-0/90 via-ink-0/10 to-ink-0/40" />
      </div>

      <div data-naval-title className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <p className="mono text-signal">02 — Naval power</p>
        <h2 className="display mt-4 text-[clamp(56px,13vw,240px)] mix-blend-difference">The sea</h2>
      </div>

      <div data-naval-after className="absolute inset-x-0 bottom-0 opacity-0">
        <div className="wrap grid gap-6 pb-[8vh] md:grid-cols-12">
          <h3 className="display text-[clamp(40px,6vw,104px)] md:col-span-7">
            The oldest<br />
            <span className="display-italic text-sand">strategic</span> space
          </h3>
          <div className="md:col-span-4 md:col-start-9 md:self-end">
            <p className="text-[16px] leading-relaxed text-paper/85">
              Most of the world’s trade still moves by sea. In a single century the capital ship changed from the big-gun battleship to the aircraft carrier — while the submarine became the most survivable platform of all.
            </p>
            <Credit id="carrier-night" label="Plate 014 — USS Ronald Reagan, night flight operations" className="mt-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
