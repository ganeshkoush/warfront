'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { AtlasCountry, AtlasSources } from '@/data/atlas';
import { useCountUp, formatCount } from '@/lib/motion/hooks';
import { cls } from '@/lib/format';

/** Splits a value into a number + unit so the number can tick up ($92.1 bn → 92.1, "bn"). */
function money(v: number): { n: number; d: number; unit: string } {
  if (v >= 1e12) return { n: v / 1e12, d: 2, unit: ' tn' };
  if (v >= 1e9) return { n: v / 1e9, d: 1, unit: ' bn' };
  return { n: v / 1e6, d: v >= 1e8 ? 0 : 1, unit: ' m' };
}
function people(v: number): { n: number; d: number; unit: string } {
  if (v >= 1e6) return { n: v / 1e6, d: 2, unit: ' m' };
  return { n: v, d: 0, unit: '' };
}

function Value({ n, d, prefix = '', unit }: { n: number; d: number; prefix?: string; unit: string }) {
  const ref = useCountUp<HTMLSpanElement>(n, { decimals: d, prefix, suffix: unit, duration: 1.2 });
  return (
    <span ref={ref} className="tabular-nums">
      {formatCount(n, d, prefix, unit)}
    </span>
  );
}

interface Row {
  label: string;
  value: { n: number; d: number; prefix?: string; unit: string } | null;
  year?: number;
  src: string;
  est?: boolean;
  hint?: string;
}

/**
 * A country's profile on the globe: latest published figures, each with its year, source and
 * licence; numbers tick up as the card opens. Missing figures say so instead of guessing.
 */
export function ProfileCard({ c, sources, onClose }: { c: AtlasCountry; sources: AtlasSources; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [c.iso3, onClose]);

  // Per-person spending only when both figures are for the same year.
  const perHead = c.spend && c.population && c.spend.y === c.population.y ? c.spend.v / c.population.v : null;

  const rows: Row[] = [
    { label: 'Military expenditure', value: c.spend ? { ...money(c.spend.v), prefix: '$' } : null, year: c.spend?.y, src: sources.spend.org, est: c.spend?.est },
    { label: 'Share of GDP', value: c.gdp ? { n: c.gdp.v, d: 1, unit: '%' } : null, year: c.gdp?.y, src: sources.gdp.org },
    { label: 'Armed forces personnel', value: c.personnel ? people(c.personnel.v) : null, year: c.personnel?.y, src: sources.personnel.org, est: true },
    { label: 'Spending per person', value: perHead != null ? { n: perHead, d: 0, prefix: '$', unit: '' } : null, year: c.spend?.y, src: 'WARFRONT calculation' },
    {
      label: 'Arms imports',
      value: c.imports ? { n: c.imports.v, d: c.imports.v < 10 ? 1 : 0, unit: ' TIV m' } : null,
      year: c.imports?.y,
      src: sources.imports.org,
      hint: 'SIPRI trend-indicator value: a measure of the volume of major arms transferred, not their price.',
    },
    { label: 'Arms exports', value: c.exports ? { n: c.exports.v, d: c.exports.v < 10 ? 1 : 0, unit: ' TIV m' } : null, year: c.exports?.y, src: sources.exports.org },
    { label: 'Population', value: c.population ? people(c.population.v) : null, year: c.population?.y, src: sources.population.org },
  ];

  return (
    <div role="dialog" aria-modal="false" aria-labelledby={`card-${c.iso3}`} className="pointer-events-auto w-full max-w-[400px] border border-[var(--line)] bg-ink-1/92 p-5 shadow-[0_30px_80px_rgba(0,0,0,.55)] backdrop-blur-md" data-lenis-prevent>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/flags/${c.iso2}.svg`} alt="" width={32} height={24} className="h-6 w-8 object-cover shadow-[0_0_0_1px_rgba(233,232,224,.15)]" />
          <div>
            <p className="mono-sm text-steel">{c.region}</p>
            <h3 id={`card-${c.iso3}`} ref={heading} tabIndex={-1} className="font-display text-[30px] leading-none outline-none">
              {c.name}
            </h3>
          </div>
        </div>
        <button type="button" onClick={onClose} className="mono-sm -mr-1 px-2 py-1 text-steel hover:text-paper" aria-label={`Close ${c.name} profile`}>
          ✕
        </button>
      </div>

      <dl className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-2.5">
            <dt className="text-[13px] text-sand" title={r.hint}>
              {r.label}
              {r.hint && <span className="text-steel"> ⓘ</span>}
            </dt>
            <dd className={cls('text-right', r.value ? 'font-display text-[24px] leading-none text-paper' : 'mono-sm text-steel')}>{r.value ? <Value {...r.value} /> : 'No reliable data'}</dd>
            {r.value && (
              <p className="mono-sm col-span-2 mt-1 text-steel">
                {r.year} · {r.src}
                {r.est && <span className="tag-est ml-2">Estimate</span>}
              </p>
            )}
          </div>
        ))}
      </dl>
      <p className="mono-sm mt-3 text-steel">
        Annual figures via World Bank WDI ·{' '}
        <a href={sources.spend.licenceUrl} target="_blank" rel="noopener noreferrer" className="link-u">
          {sources.spend.licence}
        </a>{' '}
        · not live data
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href={`/countries/${c.slug}`} className="btn text-paper">
          Country profile →
        </Link>
        <Link href={`/compare?c=${c.iso3}`} className="mono-sm link-u self-center text-sand hover:text-paper">
          Compare
        </Link>
      </div>
    </div>
  );
}
