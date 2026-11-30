'use client';

import { useRef } from 'react';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useMotion } from '@/lib/motion/hooks';
import { cls } from '@/lib/format';
import { useIdleEffect } from '@/lib/motion/idle';

const TEXT =
  'For three thousand years, advantage in war has belonged to those who best understood the technology of their age — the chariot, the longbow, the rifle, the radar, the satellite. WARFRONT is a field guide to that evolution: what was built, why it mattered, and what the record actually shows.';

/**
 * Line-art icons for the five red words. Every path uses pathLength="1", so "drawing" one is just
 * animating stroke-dashoffset from 1 (hidden) to 0 (fully drawn), whatever its real length.
 */
const ICONS: { word: string; label: string; paths: string[] }[] = [
  {
    word: 'chariot,',
    label: 'Chariot',
    paths: [
      'M30 58 m-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0', // wheel
      'M30 43 V73 M15 58 H45 M19.4 47.4 L40.6 68.6 M40.6 47.4 L19.4 68.6', // spokes
      'M22 44 L26 30 H58 L62 44 Z', // car
      'M62 40 L84 48', // pole
    ],
  },
  {
    word: 'longbow,',
    label: 'Longbow',
    paths: ['M30 8 Q66 40 30 72', 'M30 8 L30 72', 'M14 40 H76', 'M68 34 L76 40 L68 46', 'M14 40 L19 35 M14 40 L19 45'],
  },
  {
    word: 'rifle,',
    label: 'Rifle',
    paths: ['M6 38 H50 L56 34 H82 V38 H56 L54 42 H34 L24 54 H12 L18 42 H6 Z', 'M40 42 Q42 48 46 46', 'M56 32 V34'],
  },
  {
    word: 'radar,',
    label: 'Radar',
    paths: ['M18 54 Q18 22 50 22', 'M18 54 L50 22', 'M34 38 L28 68 M18 68 H44', 'M58 14 Q66 22 62 32', 'M66 8 Q78 22 70 38'],
  },
  {
    word: 'satellite.',
    label: 'Satellite',
    paths: ['M38 32 H52 V48 H38 Z', 'M8 34 H32 V46 H8 Z M16 34 V46 M24 34 V46', 'M58 34 H82 V46 H58 Z M66 34 V46 M74 34 V46', 'M32 40 H38 M52 40 H58', 'M45 32 V22 M40 18 Q45 26 50 18'],
  },
];
const EMPHASIS = new Map(ICONS.map((ic, i) => [ic.word, i]));

function Icon({ ic, i, still }: { ic: (typeof ICONS)[number]; i: number; still: boolean }) {
  return (
    // Stacked icons start hidden (the scroll timeline reveals them one at a time).
    <figure data-icon={i} className={cls('m-0 flex flex-col items-start gap-2', !still && 'invisible absolute inset-0 opacity-0')}>
      <svg viewBox="0 0 90 80" className="h-[72px] w-[81px] text-signal md:h-[120px] md:w-[135px]" aria-hidden="true">
        {ic.paths.map((d, j) => (
          <path
            key={j}
            d={d}
            pathLength={1}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1"
            strokeDashoffset={0}
          />
        ))}
      </svg>
      <figcaption className="mono-sm text-sand">
        <span className="text-steel">{String(i + 1).padStart(2, '0')} / 05</span> {ic.label}
      </figcaption>
    </figure>
  );
}

/**
 * Prologue. Pinned (desktop, Motion = full): the paragraph stays put while scrolling lights it
 * up word by word, and each red word draws its line-art icon in the left column.
 * Mobile: the same, without the pin. Reduced/off: the text is fully lit and the five icons sit in a row.
 */
export function Manifesto() {
  const root = useRef<HTMLElement>(null);
  const { full } = useMotion();

  useIdleEffect(() => {
    const el = root.current;
    if (!el || motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();

    // Words light up in sequence; when an emphasised word lights, its icon draws in and the
    // previous one fades away. Everything sits on one timeline, so scrubbing backwards undoes it.
    const build = (tl: gsap.core.Timeline) => {
      const words = gsap.utils.toArray<HTMLElement>('[data-word]', el);
      const icons = gsap.utils.toArray<HTMLElement>('[data-icon]', el);
      gsap.set(icons, { autoAlpha: 0 });
      // Attribute, not CSS: GSAP rounds CSS px values, so a 1 → 0 offset would jump instead of draw.
      gsap.set(el.querySelectorAll('[data-icon] path'), { attr: { 'stroke-dashoffset': 1 } });
      let prev: HTMLElement | null = null;
      words.forEach((w, i) => {
        const at = i * 0.3;
        // 0.42 keeps unlit words at 3.5:1 — enough for large text (WCAG AA) before you scroll.
        tl.fromTo(w, { opacity: 0.42 }, { opacity: 1, duration: 0.6 }, at);
        const k = w.dataset.emph;
        if (k !== undefined) {
          const icon = icons[Number(k)];
          if (prev) tl.to(prev, { autoAlpha: 0, y: -10, duration: 0.6 }, at);
          tl.fromTo(icon, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5 }, at);
          tl.to(icon.querySelectorAll('path'), { attr: { 'stroke-dashoffset': 0 }, duration: 1.4, stagger: 0.25 }, at);
          prev = icon;
        }
      });
    };

    mm.add('(min-width: 768px)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: '+=160%', scrub: 0.6, pin: true } });
      build(tl);
    });
    mm.add('(max-width: 767px)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 75%', end: 'bottom 55%', scrub: 0.6 } });
      build(tl);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="intro" className="relative flex min-h-[100svh] items-center bg-ink-0 py-24" aria-label="Introduction statement">
      <div className="wrap grid gap-10 md:grid-cols-12">
        <div className="md:col-span-3">
          <p className="mono text-steel" data-scramble>
            § 00 — Preface
          </p>
          <p className="mono mt-3 text-sand">Read time: the length of a scroll</p>
          {/* Icon stage: icons stack and swap while scrolling; with less motion they sit in a row. */}
          <div className={cls('mt-10', full ? 'relative h-[110px] md:h-[160px]' : 'flex flex-wrap gap-x-6 gap-y-5')}>
            {ICONS.map((ic, i) => (
              <Icon key={ic.word} ic={ic} i={i} still={!full} />
            ))}
          </div>
        </div>
        <p className="font-display text-[clamp(30px,4.1vw,72px)] leading-[1.04] tracking-[-0.01em] text-paper md:col-span-9">
          {TEXT.split(' ').map((w, i) => (
            <span key={i} data-word data-emph={EMPHASIS.get(w)} className={EMPHASIS.has(w) ? 'italic text-signal' : undefined}>
              {w}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
