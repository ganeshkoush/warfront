'use client';

/**
 * The quantitative half of the compare tool: a radar of percentile ranks, one animated bar chart
 * per metric, and an explicit "no open data" block for equipment counts.
 */
import { useEffect, useEffectEvent, useRef } from 'react';
import { getGsap, motionLevel } from '@/lib/gsap';
import { cls } from '@/lib/format';
import { METRICS, type MetricId, type Fig } from './metrics';

export interface ChartCountry {
  iso3: string;
  iso2: string;
  name: string;
  spendEst: boolean;
  values: Record<MetricId, Fig | null>;
  pct: Record<MetricId, number | null>;
}

/** Validated for colour-vision deficiency on the dark surface (dataviz validator, all pairs). */
export const COLORS = ['#3987e5', '#d95926', '#199e70'];

const HATCH = { backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 6px, rgba(233,232,224,.06) 6px 12px)' };

/** Equipment counts: published by the IISS Military Balance (paid), not under an open licence. */
const EQUIPMENT = ['Combat aircraft', 'Major surface ships & submarines', 'Main battle tanks'];

function Flag({ iso2 }: { iso2: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/flags/${iso2}.svg`} alt="" width={24} height={18} loading="lazy" className="h-3 w-4 object-cover shadow-[0_0_0_1px_rgba(233,232,224,.15)]" />;
}

/** Runs `animate` once when `el` scrolls into view, and again whenever `key` changes. */
function useEntrance(ref: React.RefObject<Element | null>, key: string, animate: (gsap: typeof import('gsap').gsap, full: boolean) => void) {
  const run = useEffectEvent(animate); // always the latest `animate`, without re-running the effect
  useEffect(() => {
    const el = ref.current;
    const level = motionLevel();
    if (!el || level === 'off') return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => run(gsap, level === 'full'), el);
    return () => ctx.revert();
  }, [ref, key]);
}

/**
 * Radar of percentile ranks: each axis is one metric, scaled 0–100 by where the country sits among
 * all countries that publish it (100 = highest). One common scale makes shapes comparable; it is
 * NOT a strength score and the axes are never added together.
 */
export function Radar({ rows }: { rows: ChartCountry[] }) {
  const ref = useRef<SVGSVGElement>(null);
  // Wide margins: the axis labels sit outside the plot and must stay inside the viewBox.
  const S = 560;
  const c = S / 2;
  const R = 160;
  const n = METRICS.length;
  const ang = (i: number) => -Math.PI / 2 + (i / n) * Math.PI * 2;
  const pt = (i: number, p: number) => [c + Math.cos(ang(i)) * R * (p / 100), c + Math.sin(ang(i)) * R * (p / 100)] as const;
  const key = rows.map((r) => r.iso3).join(',');

  // Shapes grow out of the centre one after another.
  useEntrance(ref, key, (gsap, full) =>
    gsap.from('[data-shape]', { scale: 0, opacity: 0, transformOrigin: `${c}px ${c}px`, duration: full ? 1 : 0.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: ref.current, start: 'top 85%', once: true } }),
  );

  return (
    <svg ref={ref} viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[580px]" role="img" aria-label={`Radar chart of percentile ranks for ${rows.map((r) => r.name).join(', ')}. The same values are in the table beside it.`}>
      {[25, 50, 75, 100].map((p) => (
        <polygon key={p} points={METRICS.map((_, i) => pt(i, p).join(',')).join(' ')} fill="none" stroke="rgba(233,232,224,.1)" />
      ))}
      {METRICS.map((m, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 120);
        return (
          <g key={m.id}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="rgba(233,232,224,.1)" />
            <text x={lx} y={ly} textAnchor={Math.abs(lx - c) < 8 ? 'middle' : lx > c ? 'start' : 'end'} dy="0.32em" fontSize="15" fill="#b8b6aa" fontFamily="var(--font-mono)">
              {m.short}
            </text>
          </g>
        );
      })}
      <text x={c + 4} y={c - R * 0.5 - 4} fontSize="9" fill="#6f7269" fontFamily="var(--font-mono)">
        50th
      </text>
      {rows.map((r, ci) => {
        const pts = METRICS.map((m, i) => pt(i, r.pct[m.id] ?? 0));
        return (
          <g key={r.iso3} data-shape>
            <polygon points={pts.map((p) => p.join(',')).join(' ')} fill={COLORS[ci]} fillOpacity={0.12} stroke={COLORS[ci]} strokeWidth={2} strokeLinejoin="round" />
            {METRICS.map((m, i) => {
              const [x, y] = pts[i];
              const p = r.pct[m.id];
              const v = r.values[m.id];
              return p == null || !v ? (
                // No published figure: a cross at the centre, not a point pretending to be zero.
                <path key={m.id} d={`M${x - 4},${y - 4}L${x + 4},${y + 4}M${x + 4},${y - 4}L${x - 4},${y + 4}`} stroke={COLORS[ci]} strokeWidth={1.5} />
              ) : (
                <circle key={m.id} cx={x} cy={y} r={4.5} fill={COLORS[ci]} stroke="#080b09" strokeWidth={2}>
                  <title>{`${r.name} · ${m.title}: ${m.fmt(v.v)} (${v.y}) — higher than ${p}% of reporting countries`}</title>
                </circle>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function RadarTable({ rows }: { rows: ChartCountry[] }) {
  return (
    <div className="overflow-x-auto" data-lenis-prevent>
      <table className="w-full min-w-[420px] border-collapse text-left text-[13px]">
        <caption className="sr-only">Percentile rank by metric (100 = highest among reporting countries)</caption>
        <thead>
          <tr className="mono-sm text-steel">
            <th scope="col" className="py-1.5 pr-3 font-normal">
              Percentile
            </th>
            {rows.map((r, i) => (
              <th key={r.iso3} scope="col" className="py-1.5 pr-3 text-right font-normal">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[3px] w-3 rounded-full" style={{ background: COLORS[i] }} aria-hidden="true" />
                  {r.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {METRICS.map((m) => (
            <tr key={m.id} className="border-t border-[var(--line)]">
              <th scope="row" className="py-1.5 pr-3 font-normal text-sand">
                {m.short}
              </th>
              {rows.map((r) => (
                <td key={r.iso3} className="py-1.5 pr-3 text-right font-mono tabular-nums text-paper">
                  {r.pct[m.id] ?? <span className="text-steel">No data</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One metric: a bar per country, growing from the baseline as it scrolls into view. */
export function MetricBars({ metric: m, rows, uid }: { metric: (typeof METRICS)[number]; rows: ChartCountry[]; uid: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const vals = rows.map((r) => r.values[m.id]);
  const max = Math.max(...vals.map((v) => v?.v ?? 0)) || 1;
  const years = new Set(vals.filter(Boolean).map((v) => v!.y));
  useEntrance(ref, rows.map((r) => r.iso3).join(','), (gsap, full) =>
    gsap.from('[data-cbar]', { scaleX: 0, duration: full ? 1.1 : 0.3, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true } }),
  );
  return (
    <section aria-labelledby={`${uid}-${m.id}`}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-3">
        <h2 id={`${uid}-${m.id}`} className="font-display text-[clamp(28px,2.6vw,42px)] leading-none">
          {m.title}
          {m.derived && <span className="mono-sm ml-3 align-middle text-steel">derived</span>}
        </h2>
        <p className="mono-sm text-steel">
          {m.unit} · {m.source}
        </p>
      </div>
      {years.size > 1 && <p className="mono-sm mt-3 text-signal">Data years differ between countries — compare with care.</p>}
      <ul ref={ref} className="mt-5 space-y-3">
        {rows.map((r, i) => {
          const v = r.values[m.id];
          const est = m.estimate || (r.spendEst && (m.id === 'spend' || m.id === 'gdp' || m.id === 'perHead'));
          return (
            <li key={r.iso3} className="grid items-center gap-x-5 gap-y-1 sm:grid-cols-[200px_1fr_190px]">
              <span className="flex items-center gap-2 text-[15px]">
                <Flag iso2={r.iso2} /> {r.name}
              </span>
              <span className="relative block h-6 bg-[var(--line)]/40">
                {v ? (
                  <span data-cbar className="absolute inset-y-0 left-0 block origin-left rounded-r-[4px]" style={{ width: `${Math.max(0.8, (v.v / max) * 100)}%`, background: COLORS[i] }} />
                ) : (
                  <span className="mono-sm absolute inset-0 flex items-center px-3 text-steel" style={HATCH}>
                    No reliable data
                  </span>
                )}
              </span>
              <span className={cls('mono-sm flex flex-wrap items-center gap-2 sm:justify-end', !v && 'text-steel')}>
                {v ? (
                  <>
                    <span className="text-[14px] text-paper">{m.fmt(v.v)}</span>
                    <span className="text-steel">{v.y}</span>
                    {est && <span className="tag-est">Est.</span>}
                  </>
                ) : (
                  '—'
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function EquipmentGap({ uid }: { uid: string }) {
  return (
    <section aria-labelledby={`${uid}-equip`}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-3">
        <h2 id={`${uid}-equip`} className="font-display text-[clamp(28px,2.6vw,42px)] leading-none">
          Aircraft, ships and tanks
        </h2>
        <a href="/data-sources#method-h" className="mono-sm link-u text-steel hover:text-paper">
          Why there are no counts →
        </a>
      </div>
      <ul className="mt-5 space-y-3">
        {EQUIPMENT.map((e) => (
          <li key={e} className="grid items-center gap-x-5 gap-y-1 sm:grid-cols-[200px_1fr]">
            <span className="text-[15px] text-sand">{e}</span>
            <span className="mono-sm flex min-h-6 items-center px-3 py-1 text-steel" style={HATCH}>
              No openly licensed source — counts are published by the IISS Military Balance (subscription)
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
