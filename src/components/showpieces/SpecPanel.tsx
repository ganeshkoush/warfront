'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ShowEntry, SpecFig } from '@/data/showpieces';
import { useCountUp, formatCount } from '@/lib/motion/hooks';
import { cls } from '@/lib/format';

function Num({ fig }: { fig: SpecFig }) {
  const p = fig.parsed!;
  const ref = useCountUp<HTMLSpanElement>(p.n, { decimals: p.d, prefix: p.prefix, suffix: p.suffix, duration: 1 });
  return (
    <span ref={ref} className="tabular-nums">
      {formatCount(p.n, p.d, p.prefix, p.suffix)}
    </span>
  );
}

/**
 * Published figures for real equipment, one entry at a time. Numbers that can be read safely tick up
 * when the entry changes; anything else is shown exactly as written; missing figures say so.
 */
export function SpecPanel({ entries, labels, title, tone = 'dark' }: { entries: ShowEntry[]; labels: string[]; title: string; tone?: 'dark' | 'paper' }) {
  const [i, setI] = useState(0);
  const e = entries[i];
  if (!e) return null;
  const muted = tone === 'paper' ? 'text-[#61655c]' : 'text-steel';
  return (
    <div>
      <p className={cls('mono-sm', muted)}>{title}</p>
      <div role="group" aria-label={title} className="mt-3 flex flex-wrap gap-1.5">
        {entries.map((x, k) => (
          <button key={x.slug} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={cls('chip', k === i && 'border-signal text-paper')}>
            {x.name}
          </button>
        ))}
      </div>
      <div key={e.slug} className="mt-5">
        <p className="mono-sm text-signal">
          {e.category} · {e.country}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {labels.map((l) => {
            const f = e.figs[l];
            return (
              <div key={l} className="border-t border-[var(--line)] pt-2">
                <dt className={cls('mono-sm', muted)}>{f?.label ?? l}</dt>
                <dd className={cls('mt-1', f ? 'font-display text-[clamp(24px,2.2vw,34px)] leading-none' : cls('mono-sm', muted))}>
                  {f ? f.parsed ? <Num fig={f} /> : <span className="text-[0.7em]">{f.raw}</span> : 'Not listed'}
                  {f?.estimate && <span className="tag-est ml-2 align-middle text-[10px]">Estimate</span>}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className={cls('mono-sm mt-4', muted)}>
          Published figures ·{' '}
          {e.sources.slice(0, 2).map((s, k) => (
            <span key={s.url}>
              {k > 0 && ' · '}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-u">
                {s.label.replace(/^Wikipedia — /, 'Wikipedia: ')}
              </a>
            </span>
          ))}{' '}
          ·{' '}
          <Link href={e.href} className="link-u">
            Full entry →
          </Link>
        </p>
      </div>
    </div>
  );
}
