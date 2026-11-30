'use client';

/**
 * Naval showpiece: ships at true scale. Every hull is drawn in metres on one shared waterline,
 * sterns aligned at 0 m, so each new outline reaches past the last. Scrolling (pinned, Motion =
 * full) brings ships in from smallest to largest while the view zooms out to fit; otherwise the
 * whole line-up is shown at once. Lengths are published figures; the silhouettes are schematic
 * (a generic hull per type, scaled to the real length).
 */
import Link from 'next/link';
import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { NavalShip, HullKind } from '@/data/showpieces';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { useCountUp, formatCount } from '@/lib/motion/hooks';
import { cls } from '@/lib/format';
import { useIdleEffect } from '@/lib/motion/idle';

/** Generic hulls, 1000 units long, bow to the right, waterline at y = 0 (negative = above water). */
const HULL: Record<HullKind, { above: string; below: string; detail: string }> = {
  surface: {
    above: 'M20 0 L0 -26 L950 -30 L1000 -44 L985 0 Z',
    below: 'M20 0 L985 0 L950 34 L80 34 Z',
    detail: 'M300 -26 L330 -62 L560 -62 L600 -28 Z M455 -62 L460 -98 L466 -62 Z M640 -28 L652 -52 L700 -52 L706 -28 Z',
  },
  flattop: {
    above: 'M10 0 L0 -38 L1000 -46 L988 0 Z',
    below: 'M10 0 L988 0 L955 30 L60 30 Z',
    detail: 'M690 -46 L702 -78 L770 -78 L782 -46 Z',
  },
  submarine: {
    above: 'M620 -14 L634 -42 L716 -42 L728 -14 Z',
    below: 'M0 18 Q0 -14 70 -14 L900 -14 Q1000 -10 1000 18 Q1000 44 900 48 L70 48 Q0 48 0 18 Z',
    detail: '',
  },
};

const subWide = (cb: () => void) => {
  const m = window.matchMedia('(min-width: 1024px)');
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

/** x position of `m` metres as a % of a view `w` metres wide that starts 3% left of the stern. */
const pctOf = (m: number, w: number) => ((m + w * 0.03) / w) * 100;

function Length({ ship }: { ship: NavalShip }) {
  const p = ship.figs.Length!.parsed!;
  const ref = useCountUp<HTMLSpanElement>(p.n, { decimals: p.d, prefix: p.prefix, suffix: p.suffix, duration: 0.9 });
  return (
    <span ref={ref} className="tabular-nums">
      {formatCount(p.n, p.d, p.prefix, p.suffix)}
    </span>
  );
}

export function NavalScale({ ships }: { ships: NavalShip[] }) {
  const { motion } = useExperience();
  const wide = useSyncExternalStore(
    subWide,
    () => window.matchMedia('(min-width: 1024px)').matches,
    () => true,
  );
  const pinnedLive = motion === 'full' && wide;
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [step, setCurrent] = useState(0);
  const current = pinnedLive ? step : ships.length - 1;
  const maxLen = ships[ships.length - 1]?.length ?? 300;
  const ticks = useMemo(() => Array.from({ length: Math.floor(maxLen / 50) + 1 }, (_, i) => i * 50), [maxLen]);

  // Pinned, scrubbed: ship i appears at i/n of the scroll; the view widens to the largest shown.
  useIdleEffect(() => {
    const el = root.current;
    const s = svg.current;
    if (!el || !s || !pinnedLive || motionLevel() !== 'full') return;
    const { gsap, ScrollTrigger } = getGsap();
    const n = ships.length;
    const view = { w: ships[0].length * 2.2 };
    const ticks = ruler.current ? Array.from(ruler.current.children as HTMLCollectionOf<HTMLElement>) : [];
    const setView = () => {
      const w = view.w;
      // Height follows width, so hull proportions stay true while zooming.
      s.setAttribute('viewBox', `${-w * 0.03} ${-w * 0.21} ${w} ${w * 0.3}`);
      // The HTML ruler re-spaces its ticks for the new zoom and hides those beyond the view.
      ticks.forEach((t) => {
        const m = Number(t.dataset.m);
        t.style.left = `${pctOf(m, w)}%`;
        t.style.opacity = m <= w * 0.95 ? '1' : '0';
      });
    };
    setView();
    // Indexed by size order (the DOM order is reversed for drawing).
    const hulls = ships.map((_, i) => s.querySelector<SVGGElement>(`[data-ship="${i}"]`)!);
    gsap.set(hulls, { opacity: 0 });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el,
        start: 'top top',
        end: `+=${n * 45}%`,
        pin: true,
        scrub: 0.6,
        onUpdate: (st) => setCurrent(Math.min(n - 1, Math.floor(st.progress * n * 0.999 + 0.0001))),
      },
    });
    ships.forEach((sh, i) => {
      const at = i;
      tl.to(view, { w: sh.length * 1.18, duration: 0.7, onUpdate: setView }, at);
      tl.to(hulls[i], { opacity: 1, duration: 0.4 }, at + 0.15);
      // Earlier ships fade to outlines so the newest reads clearly.
      if (i > 0) tl.to(hulls[i - 1], { opacity: 0.45, duration: 0.4 }, at + 0.2);
    });
    tl.to({}, { duration: 0.6 }); // hold on the full line-up
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set(hulls, { clearProps: 'opacity' });
      ScrollTrigger.refresh();
    };
  }, [ships, motion, pinnedLive]);

  const fullW = maxLen * 1.18;
  const cur = ships[current];

  return (
    <section ref={root} aria-labelledby="naval-scale-h" className={cls('relative overflow-hidden bg-ink-0', pinnedLive ? 'h-[100svh]' : 'py-16')}>
      <div className={cls('wrap', pinnedLive && 'flex h-full flex-col justify-center pt-[var(--nav-h)]')}>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="mono-sm text-signal">Showpiece · to scale</p>
            <h3 id="naval-scale-h" className="mt-3 font-display text-[clamp(36px,3.6vw,60px)] leading-none">
              From submarine <span className="display-italic text-sand">to supercarrier</span>
            </h3>
            <p className="mono-sm mt-3 text-steel">Published lengths at true scale on one waterline · silhouettes are schematic, not the real profiles</p>
          </div>
          {/* Current ship (pinned) */}
          {pinnedLive && cur && (
            <div key={cur.slug} className="animate-[fadein_.5s_ease] lg:col-span-6 lg:col-start-7" aria-live="polite">
              <p className="mono-sm text-steel">
                {String(current + 1).padStart(2, '0')} / {String(ships.length).padStart(2, '0')} · {cur.category} · {cur.country}
              </p>
              <p className="mt-1 font-display text-[clamp(30px,3vw,48px)] leading-none">{cur.name}</p>
              <p className="mt-2 font-display text-[clamp(26px,2.4vw,40px)] leading-none text-sand">
                <Length ship={cur} />
                {cur.figs.Length?.estimate && <span className="tag-est ml-2 align-middle text-[10px]">Estimate</span>}
              </p>
            </div>
          )}
        </div>

        <svg
          ref={svg}
          viewBox={`${-fullW * 0.03} ${-fullW * 0.21} ${fullW} ${fullW * 0.3}`}
          className="mt-8 block h-auto w-full"
          role="img"
          aria-label={`Ships drawn to scale by length: ${ships.map((s) => `${s.name} ${s.figs.Length!.raw}`).join('; ')}.`}
          preserveAspectRatio="xMinYMid meet"
        >
          {/* Water: a band below the waterline and the line itself */}
          <rect x={-maxLen} y={0} width={maxLen * 4} height={maxLen} fill="#0d1512" />
          <line x1={-maxLen} x2={maxLen * 3} y1={0} y2={0} stroke="#7e9168" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />
          {/* Largest first, so each smaller hull is drawn in front of the bigger ones. */}
          {ships
            .map((sh, i) => ({ sh, i }))
            .reverse()
            .map(({ sh, i }) => {
              const h = HULL[sh.kind];
              const last = i === ships.length - 1;
              return (
                <g key={sh.slug} data-ship={i} transform={`scale(${sh.length / 1000})`}>
                  <path d={h.below} fill="#1a231f" stroke="#7e9168" strokeOpacity=".35" vectorEffect="non-scaling-stroke" />
                  <path d={h.above} fill={last || i === current ? '#3a4432' : '#232a20'} stroke="#c8bfa8" strokeOpacity=".55" vectorEffect="non-scaling-stroke" />
                  {h.detail && <path d={h.detail} fill="#2c3427" stroke="#c8bfa8" strokeOpacity=".4" vectorEffect="non-scaling-stroke" />}
                </g>
              );
            })}
        </svg>
        {/* Ruler: 50 m ticks, in HTML so the labels keep their size while the drawing zooms */}
        <div ref={ruler} className="relative h-6 border-t border-[var(--line)]" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} data-m={t} className="mono-sm absolute top-0 -translate-x-1/2 pt-1 text-steel" style={{ left: `${pctOf(t, fullW)}%` }}>
              <span className="mx-auto mb-0.5 block h-1.5 w-px bg-steel" />
              {t} m
            </span>
          ))}
        </div>

        {/* Every ship, its length and a link — also the text alternative to the drawing */}
        <ol className="mt-6 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {ships.map((sh, i) => (
            <li
              key={sh.slug}
              className={cls(
                'flex items-baseline justify-between gap-3 border-b border-[var(--line)] py-1.5 text-[14px] transition-colors',
                pinnedLive && i > current ? 'text-steel/50' : 'text-sand',
              )}
            >
              <Link href={sh.href} className="link-u truncate">
                {sh.name} <span className="text-steel">· {sh.country}</span>
              </Link>
              <span className="mono-sm shrink-0 text-paper">
                {sh.figs.Length!.raw}
                {sh.figs.Length!.estimate && <span className="tag-est ml-1">Est.</span>}
              </span>
            </li>
          ))}
        </ol>
        <p className="mono-sm mt-3 text-steel">Lengths: overall unless stated, as published in each class’s reference entry. Hull shapes are generic per type.</p>
      </div>
    </section>
  );
}
