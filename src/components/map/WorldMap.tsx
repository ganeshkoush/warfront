'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { geoEqualEarth, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { COUNTRIES, NUM_TO_A3, rankedBySpend } from '@/data/countries';
import type { CountryData } from '@/lib/types';
import { usdShort, compact, cls } from '@/lib/format';
import { CountryDossier } from './CountryDossier';

type Metric = 'spend' | 'gdp' | 'personnel';
const METRICS: { id: Metric; label: string; short: string }[] = [
  { id: 'spend', label: 'Military expenditure (US$)', short: 'Spending' },
  { id: 'gdp', label: 'Expenditure as % of GDP', short: '% GDP' },
  { id: 'personnel', label: 'Armed forces personnel', short: 'Personnel' },
];
const COLORS = ['#1f261d', '#2d3627', '#414c35', '#5d6a4a', '#8d9170', '#c9c0a9'];
const THRESH: Record<Metric, number[]> = {
  spend: [1e9, 5e9, 20e9, 50e9, 100e9],
  gdp: [1, 1.5, 2, 3, 5],
  personnel: [50e3, 150e3, 400e3, 1e6, 2e6],
};
const fmtThresh = (m: Metric, v: number) => (m === 'spend' ? usdShort(v).replace('.0', '') : m === 'gdp' ? `${v}%` : compact(v));

function value(c: CountryData | undefined, m: Metric): number | null {
  if (!c) return null;
  if (m === 'spend') return c.spendUsd?.value ?? null;
  if (m === 'gdp') return c.spendGdp?.value ?? null;
  return c.personnel?.value ?? null;
}
function display(c: CountryData | undefined, m: Metric): string {
  const v = value(c, m);
  if (v == null) return 'No data';
  return m === 'spend' ? usdShort(v) : m === 'gdp' ? `${v.toFixed(1)}% of GDP` : `${compact(v)} personnel`;
}
function colorFor(v: number | null, m: Metric) {
  if (v == null) return 'url(#nodata)';
  const t = THRESH[m];
  let i = 0;
  while (i < t.length && v >= t[i]) i++;
  return COLORS[i];
}

interface Shape {
  iso3: string;
  name: string;
  d: string;
}

const W = 960;
const H = 470;

export function WorldMap({ compactMode = false, initial }: { compactMode?: boolean; initial?: string }) {
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [metric, setMetric] = useState<Metric>('spend');
  const [selected, setSelected] = useState<string>(initial ?? 'IND');
  const [hover, setHover] = useState<{ iso3: string; x: number; y: number } | null>(null);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const searchId = `country-search-${uid}`;
  const resultsId = `country-results-${uid}`;

  useEffect(() => {
    let alive = true;
    import('world-atlas/countries-110m.json').then((mod) => {
      const topo = (mod.default ?? mod) as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
      const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>;
      const features = fc.features.filter((f) => f.properties?.name !== 'Antarctica');
      const projection = geoEqualEarth().fitExtent([[4, 4], [W - 4, H - 4]], { type: 'FeatureCollection', features } as FeatureCollection);
      const path = geoPath(projection);
      const out: Shape[] = features.map((f: Feature<Geometry, { name: string }>) => {
        const iso3 = NUM_TO_A3[String(f.id).padStart(3, '0')] ?? `X${f.id}`;
        return { iso3, name: COUNTRIES[iso3]?.name ?? f.properties.name, d: path(f) ?? '' };
      });
      if (!alive) return;
      setShapes(out);
      // Deep link: ?country=ISO3
      const q = new URLSearchParams(window.location.search).get('country')?.toUpperCase();
      if (q && COUNTRIES[q]) setSelected(q);
    });
    return () => {
      alive = false;
    };
  }, []);

  const ranked = useMemo(() => rankedBySpend(), []);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return Object.values(COUNTRIES)
      .filter((c) => c.name.toLowerCase().includes(q) || c.iso3.toLowerCase() === q)
      .slice(0, 6);
  }, [query]);

  const sel = COUNTRIES[selected];
  const hov = hover ? COUNTRIES[hover.iso3] : undefined;
  const hovName = hover ? shapes.find((s) => s.iso3 === hover.iso3)?.name : '';

  const onMove = (e: React.MouseEvent, iso3: string) => {
    const r = wrapRef.current?.getBoundingClientRect();
    if (!r) return;
    setHover({ iso3, x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className={cls(compactMode ? 'lg:col-span-8' : 'lg:col-span-8')}>
        <div className="flex flex-col gap-4 border-y border-[var(--line)] py-3 md:flex-row md:items-center md:justify-between">
          <div role="radiogroup" aria-label="Map metric" className="flex flex-wrap gap-2">
            {METRICS.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={metric === m.id} className="chip" onClick={() => setMetric(m.id)}>
                {m.short}
              </button>
            ))}
          </div>
          <div className="relative md:w-72">
            <label htmlFor={searchId} className="sr-only">Find a country</label>
            <input
              id={searchId}
              className="field !py-2 text-[15px]"
              placeholder="Find a country…"
              value={query}
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matches[0]) {
                  setSelected(matches[0].iso3);
                  setQuery('');
                }
              }}
              aria-controls={matches.length > 0 ? resultsId : undefined}
            />
            {matches.length > 0 && (
              <ul id={resultsId} role="listbox" className="absolute inset-x-0 top-full z-20 border border-[var(--line)] bg-ink-1 shadow-2xl">
                {matches.map((m) => (
                  <li key={m.iso3}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="flex w-full justify-between px-3 py-2 text-left text-[14px] hover:bg-olive focus:bg-olive"
                      onClick={() => {
                        setSelected(m.iso3);
                        setQuery('');
                      }}
                    >
                      {m.name}
                      <span className="mono-sm text-steel">{m.iso3}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div ref={wrapRef} className="relative mt-4" onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`World map coloured by ${METRICS.find((m) => m.id === metric)!.label}. Selected: ${sel?.name ?? 'none'}.`}>
            <defs>
              <pattern id="nodata" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="#141814" />
                <line x1="0" y1="0" x2="0" y2="5" stroke="#262c25" strokeWidth="1.5" />
              </pattern>
            </defs>
            {shapes.length === 0 && (
              <text x={W / 2} y={H / 2} textAnchor="middle" fill="#8b8e86" fontSize="12" fontFamily="var(--font-mono)">
                LOADING CARTOGRAPHY…
              </text>
            )}
            <g>
              {shapes.map((s) => {
                const c = COUNTRIES[s.iso3];
                const isSel = s.iso3 === selected;
                return (
                  <path
                    key={s.iso3 + s.d.length}
                    d={s.d}
                    fill={isSel ? 'var(--signal)' : colorFor(value(c, metric), metric)}
                    stroke={isSel ? '#080b09' : '#080b09'}
                    strokeWidth={isSel ? 0.9 : 0.4}
                    className={cls('transition-[fill] duration-500', c && 'cursor-pointer hover:brightness-150')}
                    onMouseMove={(e) => onMove(e, s.iso3)}
                    onClick={() => c && setSelected(s.iso3)}
                  >
                    <title>{`${s.name}: ${display(c, metric)}`}</title>
                  </path>
                );
              })}
            </g>
          </svg>
          {hover && hovName && (
            <div
              className="pointer-events-none absolute z-10 hidden -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap border border-[var(--line)] bg-ink-0/95 px-3 py-2 md:block"
              style={{ left: hover.x, top: hover.y }}
            >
              <p className="text-[14px]">{hovName}</p>
              <p className="mono-sm mt-0.5 text-sand">{display(hov, metric)}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Legend">
          <span className="mono-sm text-steel">{METRICS.find((m) => m.id === metric)!.label}</span>
          <span className="flex items-center">
            {COLORS.map((c, i) => (
              <span key={c} className="flex flex-col items-start">
                <span className="block h-2 w-10 sm:w-14" style={{ background: c }} />
                <span className={cls('mono-sm mt-1 h-3 text-[9px] tracking-normal text-steel', i !== 1 && i !== COLORS.length - 1 && 'invisible sm:visible')}>
                  {i === 0 ? '' : fmtThresh(metric, THRESH[metric][i - 1])}
                </span>
              </span>
            ))}
          </span>
          <span className="flex items-center gap-2">
            <svg width="14" height="8" aria-hidden="true"><rect width="14" height="8" fill="url(#nodata)" /></svg>
            <span className="mono-sm text-steel">No data</span>
          </span>
        </div>

        {!compactMode && (
          <div className="mt-6">
            <p className="mono-sm text-steel">Quick select — ten largest spenders</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ranked.slice(0, 10).map((c) => (
                <button key={c.iso3} type="button" className="chip" aria-pressed={selected === c.iso3} onClick={() => setSelected(c.iso3)}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <aside className="lg:col-span-4" aria-live="polite">
        {sel ? <CountryDossier country={sel} rank={ranked.findIndex((r) => r.iso3 === sel.iso3) + 1} total={ranked.length} compactMode={compactMode} /> : null}
      </aside>
    </div>
  );
}
