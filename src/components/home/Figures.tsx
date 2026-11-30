'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { cls } from '@/lib/format';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { useCountUp, formatCount } from '@/lib/motion/hooks';
import { SpendTrend, type TrendCountry, type TrendSource, type Series } from './SpendTrend';
import { useIdleEffect } from '@/lib/motion/idle';

export interface FigureItem {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  /** Year · source · licence — shown under the number */
  note: string;
  estimate?: boolean;
}

export interface BarItem {
  iso3: string;
  name: string;
  value: number;
  label: string;
  /** Share of the world total, % */
  share: number;
  estimate: boolean;
}

/** A number that ticks up from zero the first time it scrolls into view (see useCountUp). */
function Count({ value, decimals = 0, prefix = '', suffix = '' }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useCountUp<HTMLSpanElement>(value, { decimals, prefix, suffix });
  return (
    <span ref={ref} className="tabular-nums">
      {formatCount(value, decimals, prefix, suffix)}
    </span>
  );
}

export function Figures({
  figures,
  bars,
  year,
  worldTotal,
  barSource,
  trend,
}: {
  figures: FigureItem[];
  bars: BarItem[];
  year: number;
  /** World military expenditure, US$ */
  worldTotal: number;
  barSource: TrendSource;
  trend: { world: { usd: Series; gdp: Series }; countries: TrendCountry[]; range: [number, number]; sources: { usd: TrendSource; gdp: TrendSource } };
}) {
  const list = useRef<HTMLOListElement>(null);
  const { motion } = useExperience();
  const max = bars[0]?.value ?? 1;

  // Bars grow from the baseline one after another when the list scrolls into view.
  useIdleEffect(() => {
    const el = list.current;
    if (!el) return;
    const level = motionLevel();
    if (level === 'off') return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      gsap.from('[data-bar-fill]', {
        scaleX: 0,
        duration: level === 'full' ? 1.3 : 0.01,
        ease: 'expo.out',
        stagger: level === 'full' ? 0.07 : 0,
        scrollTrigger: { trigger: el, start: 'top 80%', once: true },
      });
    }, el);
    return () => ctx.revert();
  }, [motion]);

  return (
    <section className="paper relative py-[clamp(72px,12vw,160px)]" aria-labelledby="figures-title">
      <div className="wrap">
        <div className="grid gap-8 md:grid-cols-12">
          <p className="mono text-[#5b5f57] md:col-span-3" data-scramble>
            § 02 — The scale of it
          </p>
          <div className="md:col-span-9">
            <h2 id="figures-title" className="display text-[clamp(48px,8vw,140px)]">
              <Count value={worldTotal / 1e12} decimals={2} prefix="$" suffix=" TN" />
            </h2>
            <p className="lede mt-6 max-w-2xl text-[#2c302a]">
              Estimated world military expenditure in {year}. Figures are annual estimates compiled by SIPRI and republished by the World Bank — not live data.
            </p>
            <p className="mono-sm mt-3 text-[#61655c]">
              {year} · current US$ · {barSource.label} ·{' '}
              <a href={barSource.licenceUrl} className="link-u" target="_blank" rel="noopener noreferrer">
                {barSource.licence}
              </a>
            </p>
          </div>
        </div>

        <div className="mt-16 grid border-t border-[var(--line-dark)] sm:grid-cols-2 lg:grid-cols-4">
          {figures.map((f, i) => (
            <div key={f.label} className={cls('border-b border-[var(--line-dark)] py-8 sm:pr-6', i % 2 === 1 && 'sm:border-l sm:pl-6', i > 0 && 'lg:border-l lg:pl-6')}>
              <p className="display text-[clamp(52px,5vw,84px)] leading-none">
                <Count value={f.value} decimals={f.decimals} prefix={f.prefix} suffix={f.suffix} />
              </p>
              <p className="mt-4 text-[15px] font-medium">{f.label}</p>
              <p className="mono-sm mt-2 text-[#61655c]">
                {f.note} {f.estimate && <span className="tag-est ml-1">Estimate</span>}
              </p>
            </div>
          ))}
        </div>

        {/* Change over time */}
        <div className="mt-20 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <h3 className="font-display text-[clamp(32px,3vw,48px)] leading-none">
              {trend.range[0]}–{trend.range[1]}
            </h3>
            <p className="mt-4 max-w-sm text-[15px] text-[#3e423b]">
              World military expenditure since the last years of the Cold War. Switch to share of GDP to see spending relative to the size of each economy, and pick up to three countries to compare.
            </p>
          </div>
          <div className="md:col-span-8">
            <SpendTrend {...trend} />
          </div>
        </div>

        <div className="mt-20 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <h3 className="font-display text-[clamp(32px,3vw,48px)] leading-none">The ten largest spenders</h3>
            <p className="mt-4 max-w-sm text-[15px] text-[#3e423b]">
              Military expenditure in current US dollars, {year}. Absolute spending measures scale, not capability.
            </p>
            <Link href="/global-defence" className="btn mt-8 text-ink-1">
              Open the global map →
            </Link>
          </div>
          <ol ref={list} className="md:col-span-8">
            {bars.map((b, i) => (
              <li
                key={b.iso3}
                tabIndex={0}
                className="group grid grid-cols-[2rem_minmax(0,9rem)_1fr_auto] items-center gap-3 border-b border-[var(--line-dark)] py-2.5 outline-none focus-visible:bg-paper-2 sm:grid-cols-[2.5rem_12rem_1fr_9rem]"
                aria-label={`${i + 1}. ${b.name}: ${b.label}, ${b.share.toFixed(1)}% of the world total${b.estimate ? ', SIPRI estimate' : ''}`}
              >
                <span className="mono-sm text-[#61655c]">{String(i + 1).padStart(2, '0')}</span>
                <span className="truncate text-[15px]">{b.name}</span>
                <span className="relative h-[6px] bg-[var(--line-dark)]">
                  <span data-bar-fill className="absolute inset-y-0 left-0 origin-left rounded-r-[3px] bg-ink-1 transition-colors group-hover:bg-alert group-focus-visible:bg-alert" style={{ width: `${(b.value / max) * 100}%` }} />
                </span>
                <span className="mono-sm text-right tabular-nums">
                  {/* Hover/focus swaps the value for its share of the world total */}
                  <span className="group-hover:hidden group-focus-visible:hidden">
                    {b.label}
                    {b.estimate && <span className="text-alert"> *</span>}
                  </span>
                  <span className="hidden text-alert group-hover:inline group-focus-visible:inline">{b.share.toFixed(1)}% of world</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mono-sm mt-6 text-[#61655c] md:text-right">
          * SIPRI estimate · Hover a row for its share of the world total · Source: {barSource.label} (MS.MIL.XPND.CD) · {barSource.licence}
        </p>
      </div>
    </section>
  );
}
