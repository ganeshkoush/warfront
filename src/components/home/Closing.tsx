'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { Plate, Credit } from '@/components/ui/Plate';
import { getGsap, prefersReducedMotion } from '@/lib/gsap';
import { useIdleEffect } from '@/lib/motion/idle';

/** Closing visual: letterbox photograph opens as the wordmark rises into the footer. */
export function Closing() {
  const root = useRef<HTMLElement>(null);
  useIdleEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-close-frame]', { clipPath: 'inset(18% 0% 18% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'center center', scrub: true } });
      gsap.fromTo('[data-close-img]', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true } });
      gsap.fromTo('[data-close-word]', { yPercent: 60 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 60%', end: 'bottom bottom', scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden bg-ink-0" aria-label="Closing">
      <div data-close-frame className="relative h-[100svh] min-h-[560px]">
        <div data-close-img className="absolute inset-0">
          <Plate
            id="closing-hornet"
            alt="An F/A-18F Super Hornet in afterburner moments before a catapult launch at night"
            sizes="100vw"
            className="h-full w-full"
            imgClassName="object-[55%_55%]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-ink-0/70 via-ink-0/10 to-ink-0" />
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative flex h-full flex-col justify-between pb-6 pt-[calc(var(--nav-h)+32px)]">
          <div className="grid gap-6 md:grid-cols-12">
            <p className="mono text-sand md:col-span-3">§ End of transmission</p>
            <p className="font-display text-[clamp(28px,3vw,52px)] leading-[1.05] md:col-span-7">
              Technology changes the means of war. Understanding it is how we <em className="text-sand">reason</em> about its consequences.
            </p>
          </div>
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-5">
              <Link href="/explore" className="btn text-paper">Explore the archive →</Link>
              <Link href="/data-sources" className="mono-sm link-u text-sand">How we source our facts</Link>
            </div>
            <Credit id="closing-hornet" label="Plate 099 — F/A-18F, USS Kitty Hawk" />
          </div>
        </div>
      </div>
      <div className="overflow-hidden border-t border-[var(--line)]" aria-hidden="true">
        <p data-close-word className="display select-none whitespace-nowrap px-[var(--gutter)] pt-4 text-center text-[clamp(72px,19.5vw,380px)] leading-[0.78] text-paper">
          WARFRONT
        </p>
      </div>
    </section>
  );
}
