'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { cls } from '@/lib/format';
import { prefersReducedMotion } from '@/lib/gsap';

export interface FigureItem {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note: string;
  estimate?: boolean;
}

export interface BarItem {
  iso3: string;
  name: string;
  value: number;
  label: string;
  estimate: boolean;
}

function Counter({ item, run }: { item: FigureItem; run: boolean }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    if (prefersReducedMotion()) {
      raf = requestAnimationFrame(() => setV(item.value));
      return () => cancelAnimationFrame(raf);
    }
    const t0 = performance.now();
    const dur = 1800;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      setV(item.value * e);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, item.value]);
  return (
    <span className="tabular-nums">
      {item.prefix}
      {v.toLocaleString('en-GB', { minimumFractionDigits: item.decimals ?? 0, maximumFractionDigits: item.decimals ?? 0 })}
      {item.suffix}
    </span>
  );
}

export function Figures({ figures, bars, year, worldLabel }: { figures: FigureItem[]; bars: BarItem[]; year: number; worldLabel: string }) {
  const ref = useRef<HTMLElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setRun(true), io.disconnect()), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const max = bars[0]?.value ?? 1;

  return (
    <section ref={ref} className="paper relative py-[clamp(72px,12vw,160px)]" aria-labelledby="figures-title">
      <div className="wrap">
        <div className="grid gap-8 md:grid-cols-12">
          <p className="mono text-[#5b5f57] md:col-span-3">§ 02 — The scale of it</p>
          <div className="md:col-span-9">
            <h2 id="figures-title" className="display text-[clamp(48px,8vw,140px)]">
              {worldLabel}
            </h2>
            <p className="lede mt-6 max-w-2xl text-[#2c302a]">
              Estimated world military expenditure in {year}. Figures are annual estimates compiled by SIPRI and republished by the World Bank — not live data.
            </p>
          </div>
        </div>

        <div className="mt-16 grid border-t border-[var(--line-dark)] sm:grid-cols-2 lg:grid-cols-4">
          {figures.map((f, i) => (
            <div key={f.label} className={cls('border-b border-[var(--line-dark)] py-8 sm:pr-6', i % 2 === 1 && 'sm:border-l sm:pl-6', i > 0 && 'lg:border-l lg:pl-6')}>
              <p className="display text-[clamp(52px,5vw,84px)] leading-none">
                <Counter item={f} run={run} />
              </p>
              <p className="mt-4 text-[15px] font-medium">{f.label}</p>
              <p className="mono-sm mt-2 text-[#61655c]">
                {f.note} {f.estimate && <span className="tag-est ml-1">Estimate</span>}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-20 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <h3 className="font-display text-[clamp(32px,3vw,48px)] leading-none">The ten largest spenders</h3>
            <p className="mt-4 max-w-sm text-[15px] text-[#3e423b]">
              Military expenditure in current US dollars, {year}. Absolute spending measures scale, not capability.
            </p>
            <Link href="/global-defence" className="btn mt-8 text-ink-1">Open the global map →</Link>
          </div>
          <ol className="md:col-span-8">
            {bars.map((b, i) => (
              <li key={b.iso3} className="grid grid-cols-[2rem_minmax(0,9rem)_1fr_auto] items-center gap-3 border-b border-[var(--line-dark)] py-2.5 sm:grid-cols-[2.5rem_12rem_1fr_7rem]">
                <span className="mono-sm text-[#61655c]">{String(i + 1).padStart(2, '0')}</span>
                <span className="truncate text-[15px]">{b.name}</span>
                <span className="relative h-[6px] bg-[var(--line-dark)]">
                  <span
                    className="absolute inset-y-0 left-0 origin-left bg-ink-1 transition-transform duration-[1400ms] ease-[cubic-bezier(.2,.7,.1,1)]"
                    style={{ width: `${(b.value / max) * 100}%`, transform: `scaleX(${run ? 1 : 0})`, transitionDelay: `${i * 70}ms` }}
                  />
                </span>
                <span className="mono-sm text-right tabular-nums">
                  {b.label}
                  {b.estimate && <span className="text-alert"> *</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mono-sm mt-6 text-[#61655c] md:text-right">
          * SIPRI estimate · Source: SIPRI Military Expenditure Database via World Bank WDI (MS.MIL.XPND.CD)
        </p>
      </div>
    </section>
  );
}
