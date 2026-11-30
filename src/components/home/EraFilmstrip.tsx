'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { ERAS } from '@/data/history';
import { Plate } from '@/components/ui/Plate';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useIdleEffect } from '@/lib/motion/idle';

/** First year of each era, read from its span ("c. 1300 BCE – 476 CE" → -1300). BCE is negative. */
const START = ERAS.map((e) => {
  const m = /^(?:c\.\s*)?(\d+)\s*(BCE)?/.exec(e.span);
  return m ? Number(m[1]) * (m[2] ? -1 : 1) : 0;
});
const FIRST = START[0];

function formatYear(y: number, today: number) {
  if (y >= today) return 'Today';
  const r = Math.round(y);
  if (r < 0) return `c. ${-r} BCE`;
  if (r < 1000) return `${r} CE`;
  return String(r);
}
const FIRST_LABEL = formatYear(FIRST, Infinity);

/**
 * Background tone per era — bronze, iron, gunpowder smoke, trench mud, wartime steel,
 * Cold War steel-blue, desert dusk, digital. Deliberately close to black so text contrast holds.
 */
const TONES = ['#2a2117', '#1f1f1d', '#241e18', '#1f2118', '#1b1d1b', '#141a1f', '#211d16', '#0b1517'];

/**
 * Signature moment (desktop, Motion = full): the section pins and vertical scroll pans a
 * filmstrip of eight eras sideways. A timeline along the bottom draws itself from c. 1300 BCE to
 * today, a year counter follows the card in the centre of the screen, and the background tone and
 * film grain shift from bronze to digital. Mobile and reduced motion: a native swipe row.
 */
export function EraFilmstrip() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const year = useRef<HTMLSpanElement>(null);

  useIdleEffect(() => {
    const el = root.current;
    const tr = track.current;
    if (!el || !tr || motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    const today = new Date().getFullYear();
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-era]', el);
      const ticks = gsap.utils.toArray<HTMLElement>('[data-tick]', el);
      const dist = () => tr.scrollWidth - window.innerWidth;

      // Where each card's centre sits on the track; recomputed whenever ScrollTrigger refreshes.
      let centres: number[] = [];
      let tickAt: number[] = [];
      const measure = () => {
        centres = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
        // Put each era's tick where that card reaches the middle of the screen. The first cards
        // start out already past the middle, so keep ticks at least 4% apart to stay legible.
        const d = dist();
        tickAt = [];
        ticks.forEach((t, i) => {
          const raw = gsap.utils.clamp(0, 1, (centres[i] - window.innerWidth / 2) / d);
          const p = i === 0 ? raw : Math.max(raw, tickAt[i - 1] + 0.04);
          tickAt.push(p);
          t.style.left = `${p * 100}%`;
        });
      };

      const toneAt = gsap.utils.interpolate(TONES);
      const setBg = gsap.quickSetter(el, 'backgroundColor');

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
          onRefresh: measure,
          onUpdate: (st) => {
            const p = st.progress;
            el.style.setProperty('--p', String(p));
            setBg(toneAt(p));
            // Year under the centre of the screen: interpolate between the start years of the
            // two cards either side of it (past the last card, run on to today).
            const c = p * dist() + window.innerWidth / 2;
            let y = FIRST;
            if (c <= centres[0]) y = FIRST;
            else if (c >= centres[centres.length - 1]) {
              const last = centres[centres.length - 1];
              const k = Math.min(1, (c - last) / (window.innerWidth * 0.5));
              y = START[START.length - 1] + k * (today - START[START.length - 1]);
            } else {
              const i = centres.findIndex((x) => x > c) - 1;
              const k = (c - centres[i]) / (centres[i + 1] - centres[i]);
              y = START[i] + k * (START[i + 1] - START[i]);
            }
            if (year.current) year.current.textContent = formatYear(y, today);
            ticks.forEach((t, i) => t.classList.toggle('is-past', p >= tickAt[i] - 0.001));
          },
        },
      });
      measure();

      cards.forEach((card) => {
        const img = card.querySelector('[data-era-img]');
        // Inside each frame: the photo pans the other way and settles from a slight zoom.
        gsap.fromTo(
          img,
          { xPercent: -8, scale: 1.16 },
          { xPercent: 8, scale: 1.02, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } },
        );
        // Title rises out of its mask as the card comes in.
        gsap.from(card.querySelectorAll('[data-era-title]'), {
          yPercent: 110,
          duration: 0.9,
          ease: 'expo.out',
          stagger: 0.08,
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 78%', toggleActions: 'play none none reverse' },
        });
      });

      return () => {
        el.style.removeProperty('--p');
        el.style.removeProperty('background-color');
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="eras" className="era-strip relative overflow-hidden bg-ink-1 lg:h-[100svh]" aria-label="Eras of warfare">
      {/* Era atmosphere: grain fades as we approach the present; scanlines arrive with the digital age. */}
      <div className="grain era-grain pointer-events-none absolute inset-0 hidden overflow-hidden lg:block" aria-hidden="true" />
      <div className="era-scan pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true" />

      <div className="wrap relative flex items-end justify-between gap-6 pb-8 pt-24 lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:pt-[calc(var(--nav-h)+28px)]">
        <div>
          <p className="mono text-steel" data-scramble>
            § 01 — Three thousand years
          </p>
          <h2 className="display mt-3 text-[clamp(44px,6vw,104px)]">
            Eight eras<span className="display-italic text-sand"> of</span> war
          </h2>
        </div>
        <div className="hidden text-right lg:block" aria-hidden="true">
          <p className="mono-sm text-steel">Scroll position</p>
          <span ref={year} className="display mt-1 block text-[clamp(36px,3.6vw,64px)] tabular-nums text-paper">
            {FIRST_LABEL}
          </span>
        </div>
      </div>

      <div
        ref={track}
        data-era-track
        className="no-scrollbar relative flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-4 overflow-x-auto px-[var(--gutter)] pb-16 lg:h-full lg:snap-none lg:items-end lg:gap-6 lg:overflow-visible motion-reduce:lg:overflow-x-auto lg:pb-[13vh] lg:pt-[calc(var(--nav-h)+170px)]"
      >
        {ERAS.map((era, i) => (
          <article key={era.id} data-era className="group relative flex w-[82vw] shrink-0 snap-start flex-col sm:w-[56vw] lg:h-full lg:w-[38vw] xl:w-[32vw]">
            <div className="relative aspect-[4/5] overflow-hidden lg:aspect-auto lg:flex-1">
              <div data-era-img className="absolute inset-[-10%]">
                <Plate id={era.image} alt={era.imageAlt} sizes="(min-width:1024px) 40vw, 82vw" className="h-full w-full" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-ink-0/90 via-ink-0/20 to-transparent" />
              <span className="display absolute left-4 top-3 text-[clamp(56px,6vw,110px)] text-paper/20">{era.index}</span>
              <div className="absolute inset-x-4 bottom-4">
                <p className="mask-line">
                  <span data-era-title className="mono-sm block text-signal">
                    {era.span}
                  </span>
                </p>
                <h3 className="display mt-2 text-[clamp(30px,2.6vw,48px)]">
                  <span className="mask-line">
                    <span data-era-title className="block">
                      {era.name}
                    </span>
                  </span>
                </h3>
              </div>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] py-4">
              <p className="max-w-xs text-[15px] leading-snug text-sand">{era.summary}</p>
              <Link href={`/history#${era.id}`} className="mono-sm link-u shrink-0 text-paper" aria-label={`Read about ${era.name}`}>
                Read →
              </Link>
            </div>
            <span className="sr-only">
              Era {i + 1} of {ERAS.length}
            </span>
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

      {/* Timeline: draws itself from c. 1300 BCE to today as the strip pans. Desktop only. */}
      <div className="wrap pointer-events-none absolute inset-x-0 bottom-[4.5vh] z-10 hidden lg:block" aria-hidden="true">
        <div className="relative h-px w-full bg-[var(--line)]">
          <div className="absolute inset-0 h-px origin-left bg-signal" style={{ transform: 'scaleX(var(--p, 0))' }} />
          {ERAS.map((era, i) => (
            <span key={era.id} data-tick className="era-tick absolute top-0 -translate-x-1/2" style={{ left: `${(i / ERAS.length) * 100}%` }}>
              <span className="block h-2 w-px -translate-y-1/2 bg-steel" />
              <span className="mono-sm mt-2 block whitespace-nowrap text-steel">{era.index}</span>
            </span>
          ))}
        </div>
        <div className="mono-sm mt-7 flex justify-between text-steel">
          <span>{FIRST_LABEL}</span>
          <span>Today</span>
        </div>
      </div>
    </section>
  );
}
