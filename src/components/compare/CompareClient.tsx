'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useExperience } from '@/lib/experience/Experience';
import { usdShort, compact, num, cls } from '@/lib/format';

export interface CompareCountry {
  iso3: string;
  iso2: string;
  slug: string;
  name: string;
  region: string;
  availability: 'profile' | 'statistics' | 'limited';
  spend: { v: number; y: number; est: boolean } | null;
  gdp: { v: number; y: number } | null;
  personnel: { v: number; y: number } | null;
  /** [year, US$ millions] */
  trend: [number, number][];
  profile: { overview: string; air: string; naval: string; land?: string; history: string; inventory: string[]; industry?: string[] } | null;
  library: { air: number; naval: number; land: number; systems: number; names: string[] };
}

const MAX = 5;
const COLORS = ['#d0564a', '#c9c0a9', '#7e9168', '#8b8e86', '#e9e8e0'];
const PRESETS: { label: string; iso: string[] }[] = [
  { label: 'Five regions', iso: ['IND', 'POL', 'SAU', 'NGA', 'BRA'] },
  { label: 'Asia-Pacific navies', iso: ['JPN', 'KOR', 'IDN', 'AUS', 'SGP'] },
  { label: 'Africa', iso: ['EGY', 'DZA', 'NGA', 'ZAF', 'KEN'] },
  { label: 'South America', iso: ['BRA', 'ARG', 'CHL', 'COL'] },
  { label: 'Nordic', iso: ['SWE', 'NOR', 'FIN', 'DNK'] },
];

type MetricId = 'spend' | 'gdp' | 'personnel';
const METRICS: { id: MetricId; title: string; unit: string; source: string; fmt: (v: number) => string }[] = [
  { id: 'spend', title: 'Defence expenditure', unit: 'Current US$', source: 'SIPRI via World Bank', fmt: usdShort },
  { id: 'gdp', title: 'Expenditure as share of GDP', unit: '% of GDP', source: 'SIPRI via World Bank', fmt: (v) => `${v.toFixed(1)}%` },
  { id: 'personnel', title: 'Armed forces personnel', unit: 'Persons, incl. paramilitary (estimate)', source: 'IISS via World Bank', fmt: compact },
];

function Flag({ iso2, className }: { iso2: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/flags/${iso2}.svg`} alt="" width={24} height={18} className={cls('object-cover shadow-[0_0_0_1px_rgba(233,232,224,.15)]', className)} />;
}

function TrendCompare({ rows, mode }: { rows: CompareCountry[]; mode: 'abs' | 'index' }) {
  const W = 760, H = 300, L = 60, R = 80, T = 16, B = 30;
  const series = rows
    .map((r, i) => {
      const t = r.trend;
      if (t.length < 2) return null;
      const base = t[0][1];
      return { r, color: COLORS[i], pts: t.map(([y, v]) => [y, mode === 'index' ? (v / base) * 100 : v] as [number, number]) };
    })
    .filter(Boolean) as { r: CompareCountry; color: string; pts: [number, number][] }[];
  if (!series.length) return <p className="mono-sm text-steel">None of the selected countries has an annual expenditure series.</p>;
  const xs = series.flatMap((s) => s.pts.map((p) => p[0]));
  const ys = series.flatMap((s) => s.pts.map((p) => p[1]));
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = mode === 'index' ? Math.min(...ys, 100) * 0.92 : 0;
  const y1 = Math.max(...ys) * 1.08;
  const x = (v: number) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => y0 + t * (y1 - y0));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Expenditure trend ${mode === 'index' ? 'indexed to first year = 100' : 'in current US$'} for ${series.map((s) => s.r.name).join(', ')}`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(233,232,224,.08)" />
          <text x={L - 8} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#8b8e86" fontFamily="var(--font-mono)">
            {mode === 'index' ? Math.round(t) : usdShort(t * 1e6).replace('.0 ', ' ')}
          </text>
        </g>
      ))}
      {mode === 'index' && <line x1={L} x2={W - R} y1={y(100)} y2={y(100)} stroke="rgba(233,232,224,.3)" strokeDasharray="3 4" />}
      {Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i).map((yr) => (
        <text key={yr} x={x(yr)} y={H - 10} textAnchor="middle" fontSize="10" fill="#8b8e86" fontFamily="var(--font-mono)">{String(yr).slice(2)}</text>
      ))}
      {series.map((s) => {
        const d = s.pts.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a).toFixed(1)},${y(b).toFixed(1)}`).join('');
        const last = s.pts[s.pts.length - 1];
        return (
          <g key={s.r.iso3}>
            <path d={d} fill="none" stroke={s.color} strokeWidth="1.8" />
            {s.pts.map(([a, b]) => (
              <circle key={a} cx={x(a)} cy={y(b)} r="2.2" fill={s.color}>
                <title>{`${s.r.name} ${a}: ${mode === 'index' ? Math.round(b) : usdShort(b * 1e6)}`}</title>
              </circle>
            ))}
            <text x={x(last[0]) + 8} y={y(last[1]) + 3} fontSize="10" fill={s.color} fontFamily="var(--font-mono)">{s.r.iso3}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function CompareClient({ all }: { all: CompareCountry[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { markCompared, play } = useExperience();
  const byIso = useMemo(() => Object.fromEntries(all.map((c) => [c.iso3, c])), [all]);
  const picked = useMemo(
    () =>
      (params.get('c') ?? '')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s, i, a) => byIso[s] && a.indexOf(s) === i)
        .slice(0, MAX),
    [params, byIso],
  );
  const rows = picked.map((p) => byIso[p]);
  const [query, setQuery] = useState('');
  const [trendMode, setTrendMode] = useState<'abs' | 'index'>('index');
  const uid = useId();

  useEffect(() => {
    if (rows.length >= 2) markCompared();
  }, [rows.length, markCompared]);

  const setPicked = (next: string[]) => {
    play('tick');
    const q = next.length ? `?c=${next.join(',')}` : '';
    router.replace(`${pathname}${q}`, { scroll: false });
  };
  const add = (iso: string) => {
    if (picked.includes(iso) || picked.length >= MAX) return;
    setPicked([...picked, iso]);
    setQuery('');
  };
  const remove = (iso: string) => setPicked(picked.filter((p) => p !== iso));

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return all.filter((c) => !picked.includes(c.iso3) && (c.name.toLowerCase().includes(q) || c.iso3.toLowerCase() === q)).slice(0, 7);
  }, [query, all, picked]);

  return (
    <div>
      {/* Selection */}
      <div className="sticky top-[var(--nav-h)] z-20 -mx-[var(--gutter)] border-b border-[var(--line)] bg-ink-0/92 px-[var(--gutter)] py-4 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          {rows.map((r, i) => (
            <span key={r.iso3} className="inline-flex items-center gap-2 border border-[var(--line)] py-1.5 pl-2 pr-1">
              <span className="h-2 w-2" style={{ background: COLORS[i] }} aria-hidden="true" />
              <Flag iso2={r.iso2} className="h-3 w-4" />
              <span className="text-[14px]">{r.name}</span>
              <button type="button" onClick={() => remove(r.iso3)} className="mono-sm px-1.5 text-steel hover:text-paper" aria-label={`Remove ${r.name}`}>✕</button>
            </span>
          ))}
          {picked.length < MAX && (
            <div className="relative min-w-[220px] flex-1">
              <label htmlFor={`${uid}-q`} className="sr-only">Add a country</label>
              <input
                id={`${uid}-q`}
                className="field !py-1.5 !text-[15px]"
                placeholder={picked.length ? 'Add another country…' : 'Add a country to compare…'}
                value={query}
                autoComplete="off"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && results[0] && add(results[0].iso3)}
              />
              {results.length > 0 && (
                <ul className="absolute inset-x-0 top-full z-30 mt-1 border border-[var(--line)] bg-ink-1 shadow-2xl">
                  {results.map((c) => (
                    <li key={c.iso3}>
                      <button type="button" onClick={() => add(c.iso3)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-olive/60">
                        <Flag iso2={c.iso2} className="h-3 w-4" />
                        <span className="text-[14px]">{c.name}</span>
                        <span className="mono-sm ml-auto text-steel">{c.region}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <span className="mono-sm text-steel">{picked.length}/{MAX}</span>
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          <span className="mono-sm self-center pr-1 text-steel">Try</span>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="chip" onClick={() => setPicked(p.iso.filter((i) => byIso[i]).slice(0, MAX))}>{p.label}</button>
          ))}
          {picked.length > 0 && <button type="button" className="chip" onClick={() => setPicked([])}>Clear</button>}
        </div>
      </div>

      {rows.length < 2 ? (
        <div className="py-24 text-center">
          <p className="display text-[clamp(40px,6vw,96px)] text-sand">Choose {rows.length ? 'one more' : 'two or more'}</p>
          <p className="mx-auto mt-4 max-w-md text-[15px] text-steel">Search above or try a preset. Each metric is compared on its own, with its year and source, because the data does not support a single overall score.</p>
        </div>
      ) : (
        <div className="space-y-20 py-14">
          <p className="mono-sm max-w-3xl border-l-2 border-[var(--alert)] pl-4 leading-relaxed text-sand">
            No overall ranking: expenditure, personnel and capabilities measure different things, data years differ, and some figures are estimates. WARFRONT
            deliberately does not combine them into a single “military strength” score.
          </p>

          {METRICS.map((m) => {
            const vals = rows.map((r) => r[m.id]);
            const max = Math.max(...vals.map((v) => v?.v ?? 0)) || 1;
            const years = new Set(vals.filter(Boolean).map((v) => v!.y));
            return (
              <section key={m.id} aria-labelledby={`${uid}-${m.id}`}>
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-3">
                  <h2 id={`${uid}-${m.id}`} className="font-display text-[clamp(30px,3vw,48px)] leading-none">{m.title}</h2>
                  <p className="mono-sm text-steel">{m.unit} · {m.source}</p>
                </div>
                {years.size > 1 && <p className="mono-sm mt-3 text-signal">Data years differ between countries — compare with care.</p>}
                <ul className="mt-5 space-y-4">
                  {rows.map((r, i) => {
                    const v = r[m.id];
                    return (
                      <li key={r.iso3} className="grid items-center gap-x-5 gap-y-1 sm:grid-cols-[200px_1fr_170px]">
                        <span className="flex items-center gap-2 text-[15px]"><Flag iso2={r.iso2} className="h-3 w-4" /> {r.name}</span>
                        <span className="relative block h-7 bg-[var(--line)]/40">
                          {v ? (
                            <span className="absolute inset-y-0 left-0 block transition-[width] duration-700" style={{ width: `${Math.max(0.6, (v.v / max) * 100)}%`, background: COLORS[i] }} />
                          ) : (
                            <span className="mono-sm absolute inset-0 flex items-center px-3 text-steel" style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 6px, rgba(233,232,224,.06) 6px 12px)' }}>No published figure</span>
                          )}
                        </span>
                        <span className="mono-sm flex flex-wrap items-center gap-2 sm:justify-end">
                          {v ? (
                            <>
                              <span className="text-[14px] text-paper">{m.fmt(v.v)}</span>
                              <span className="text-steel">{v.y}</span>
                              {(m.id === 'personnel' || r.spend?.est) && <span className="tag-est">Est.</span>}
                            </>
                          ) : (
                            <span className="text-steel">—</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <section aria-labelledby={`${uid}-trend`}>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-3">
              <h2 id={`${uid}-trend`} className="font-display text-[clamp(30px,3vw,48px)] leading-none">Expenditure trend</h2>
              <div className="flex gap-2" role="group" aria-label="Trend scale">
                <button type="button" className="chip" aria-pressed={trendMode === 'index'} onClick={() => setTrendMode('index')}>Indexed (first year = 100)</button>
                <button type="button" className="chip" aria-pressed={trendMode === 'abs'} onClick={() => setTrendMode('abs')}>Current US$</button>
              </div>
            </div>
            <div className="mt-6">
              <TrendCompare rows={rows} mode={trendMode} />
            </div>
            <p className="mono-sm mt-3 text-steel">Nominal values, not adjusted for inflation or exchange rates. Indexing shows relative growth regardless of size. SIPRI via World Bank.</p>
          </section>

          <section aria-labelledby={`${uid}-cat`}>
            <div className="border-b border-[var(--line)] pb-3">
              <h2 id={`${uid}-cat`} className="font-display text-[clamp(30px,3vw,48px)] leading-none">Categories, side by side</h2>
              <p className="mono-sm mt-2 text-steel">Qualitative editorial overviews — not inventories. Blank where nothing has been documented.</p>
            </div>
            <div className="hscroll mt-6 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left align-top">
                <thead>
                  <tr>
                    <th className="w-[150px]" />
                    {rows.map((r, i) => (
                      <th key={r.iso3} scope="col" className="border-b border-[var(--line)] px-4 pb-3 font-normal">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-2" style={{ background: COLORS[i] }} />
                          <Link href={`/countries/${r.slug}`} className="link-u font-display text-[24px]">{r.name}</Link>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-[14px] leading-relaxed">
                  {(
                    [
                      ['Air', (r: CompareCountry) => r.profile?.air],
                      ['Naval', (r: CompareCountry) => r.profile?.naval],
                      ['Land', (r: CompareCountry) => r.profile?.land],
                      ['Capabilities', (r: CompareCountry) => r.profile?.inventory.join(' · ')],
                      ['Defence industry', (r: CompareCountry) => r.profile?.industry?.join(', ')],
                      ['History', (r: CompareCountry) => r.profile?.history],
                      ['Technology development', (r: CompareCountry) => (r.library.names.length ? `WARFRONT library entries designed or built here: ${r.library.names.slice(0, 6).join(', ')}${r.library.names.length > 6 ? '…' : ''}` : undefined)],
                    ] as const
                  ).map(([label, get]) => (
                    <tr key={label}>
                      <th scope="row" className="mono-sm border-b border-[var(--line)] py-4 pr-4 align-top font-normal text-steel">{label}</th>
                      {rows.map((r) => {
                        const t = get(r);
                        return (
                          <td key={r.iso3} className="border-b border-[var(--line)] px-4 py-4 align-top text-sand">
                            {t ?? <span className="mono-sm text-steel/70">Not documented</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="mono-sm py-4 pr-4 align-top font-normal text-steel">Library entries</th>
                    {rows.map((r) => (
                      <td key={r.iso3} className="px-4 py-4 align-top">
                        <span className="mono-sm text-sand">
                          Air {r.library.air} · Naval {r.library.naval} · Land {r.library.land} · Systems {r.library.systems}
                        </span>
                        <span className="mono-sm mt-1 block text-steel">Coverage on this site, not national holdings</span>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <p className="mono-sm text-steel">
            Personnel figures: IISS estimates including paramilitary forces, {num(new Set(rows.map((r) => r.personnel?.y).filter(Boolean)).size)} distinct data year(s). Expenditure: SIPRI; estimates for China, Russia and Saudi Arabia are labelled by SIPRI.
          </p>
        </div>
      )}
    </div>
  );
}
