'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import { ERAS } from '@/data/history';
import { Plate } from '@/components/ui/Plate';
import { getGsap, prefersReducedMotion } from '@/lib/gsap';

/** Signature moment: vertical scroll drives a horizontal pan across 3,000 years (desktop). Native swipe on mobile. */
export function EraFilmstrip() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    const tr = track.current;
    if (!el || !tr || prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const dist = () => tr.scrollWidth - window.innerWidth;
      const tween = gsap.to(tr, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => '+=' + dist(),
          scrub: 0.8,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (st) => {
            el.style.setProperty('--p', String(st.progress));
          },
        },
      });
      // Parallax inside each frame
      gsap.utils.toArray<HTMLElement>('[data-era-img]').forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -8 },
          { xPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } },
        );
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="eras" className="relative overflow-hidden bg-ink-1 lg:h-[100svh]" aria-label="Eras of warfare">
      <div className="wrap flex items-end justify-between gap-6 pb-8 pt-24 lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:pt-[calc(var(--nav-h)+28px)]">
        <div>
          <p className="mono text-steel">§ 01 — Three thousand years</p>
          <h2 className="display mt-3 text-[clamp(44px,6vw,104px)]">
            Eight eras<span className="display-italic text-sand"> of</span> war
          </h2>
        </div>
        <div className="hidden w-64 lg:block" aria-hidden="true">
          <div className="h-px w-full bg-[var(--line)]">
            <div className="h-px origin-left bg-signal" style={{ transform: 'scaleX(var(--p, 0))' }} />
          </div>
          <div className="mono-sm mt-2 flex justify-between text-steel">
            <span>c. 1300 BCE</span>
            <span>Today</span>
          </div>
        </div>
      </div>

      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-4 overflow-x-auto px-[var(--gutter)] pb-16 lg:h-full lg:snap-none lg:items-end lg:gap-6 lg:overflow-visible motion-reduce:lg:overflow-x-auto lg:pb-[6vh] lg:pt-[calc(var(--nav-h)+170px)]"
      >
        {ERAS.map((era, i) => (
          <article
            key={era.id}
            className="group relative flex w-[82vw] shrink-0 snap-start flex-col sm:w-[56vw] lg:h-full lg:w-[38vw] xl:w-[32vw]"
          >
            <div className="relative aspect-[4/5] overflow-hidden lg:aspect-auto lg:flex-1">
              <div data-era-img className="absolute inset-[-10%]">
                <Plate id={era.image} alt={era.imageAlt} sizes="(min-width:1024px) 40vw, 82vw" className="h-full w-full" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-ink-0/90 via-ink-0/20 to-transparent" />
              <span className="display absolute left-4 top-3 text-[clamp(56px,6vw,110px)] text-paper/20">{era.index}</span>
              <div className="absolute inset-x-4 bottom-4">
                <p className="mono-sm text-signal">{era.span}</p>
                <h3 className="display mt-2 text-[clamp(30px,2.6vw,48px)]">{era.name}</h3>
              </div>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] py-4">
              <p className="max-w-xs text-[15px] leading-snug text-sand">{era.summary}</p>
              <Link href={`/history#${era.id}`} className="mono-sm shrink-0 text-paper link-u" aria-label={`Read about ${era.name}`}>
                Read →
              </Link>
            </div>
            <span className="sr-only">Era {i + 1} of {ERAS.length}</span>
          </article>
        ))}
        <div className="flex w-[70vw] shrink-0 snap-start flex-col justify-end pb-8 sm:w-[40vw] lg:w-[28vw]">
          <p className="font-display text-[clamp(28px,2.4vw,40px)] leading-tight text-paper">
            Each era is documented with dated events — and a clearly labelled note of <em className="text-sand">interpretation</em>.
          </p>
          <Link href="/history" className="btn mt-8 self-start text-paper">
            Open the timeline →
          </Link>
        </div>
      </div>
    </section>
  );
}
