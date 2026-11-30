'use client';

/**
 * Military expenditure over time, 1988 → latest: the world total plus up to three countries the
 * reader picks from the ten largest spenders. One y-axis at a time — switch between US$ and % of GDP
 * rather than mixing the two (never a dual axis).
 *
 * Built with d3-scale + d3-shape for the maths and plain SVG for the drawing, so React owns the DOM.
 * The lines draw themselves as the chart scrolls through the viewport (GSAP ScrollTrigger, scrubbed),
 * with a marker riding the tip of the world line and showing the year it has reached.
 *
 * Reading aids: crosshair + tooltip on hover or arrow keys, legend + direct labels at the line ends,
 * and a full data table under "View as table". Gaps in a line are years with no published figure.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { line as d3line, area as d3area } from 'd3-shape';
import { max as d3max } from 'd3-array';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import { useIdleEffect } from '@/lib/motion/idle';

export type Series = [number, number][];
export interface TrendCountry {
  iso3: string;
  name: string;
  usd: Series;
  gdp: Series;
}
export interface TrendSource {
  label: string;
  url: string;
  licence: string;
  licenceUrl: string;
  updated: string | null;
}

type Mode = 'usd' | 'gdp';

/** Country colours, validated for colour-vision deficiency on the paper surface (dataviz validator, all pairs). */
const SLOTS = ['#2f6aa8', '#c4622b', '#1f9e8a'];
const WORLD_COLOR = '#111612';

const fmtUsd = (m: number) => (m >= 1e6 ? `$${(m / 1e6).toFixed(m >= 1e7 ? 1 : 2)} tn` : m >= 1e3 ? `$${(m / 1e3).toFixed(m >= 1e5 ? 0 : 1)} bn` : `$${m.toFixed(0)} m`);
const fmtAxisUsd = (m: number) => (m === 0 ? '0' : m >= 1e6 ? `$${+(m / 1e6).toFixed(1)}tn` : `$${+(m / 1e3).toFixed(0)}bn`);
const fmtPct = (v: number) => `${v.toFixed(1)}%`;

/** Shorter names for the direct labels on narrow screens (the legend keeps the full name). */
const SHORT: Record<string, string> = { 'Russian Federation': 'Russia', 'United States': 'US', 'United Kingdom': 'UK', 'Saudi Arabia': 'Saudi Ar.' };

export function SpendTrend({
  world,
  countries,
  range,
  sources,
}: {
  world: { usd: Series; gdp: Series };
  countries: TrendCountry[];
  range: [number, number];
  sources: { usd: TrendSource; gdp: TrendSource };
}) {
  const { motion } = useExperience();
  const [mode, setMode] = useState<Mode>('usd');
  // Slot per selected country: colour follows the country, so deselecting one never repaints the others.
  const [picked, setPicked] = useState<(string | null)[]>(() => countries.slice(0, 3).map((c) => c.iso3));
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const tableId = useId();
  const clipId = `trend-clip-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [y0, y1] = range;
  const years = useMemo(() => Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i), [y0, y1]);
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);

  // Visible series, world first. Values keyed by year so missing years stay missing.
  const series = useMemo(() => {
    const toMap = (s: Series) => new Map(s);
    const list = [{ key: 'WLD', name: 'World total', color: WORLD_COLOR, world: true, values: toMap(mode === 'usd' ? world.usd : world.gdp) }];
    picked.forEach((iso, slot) => {
      const c = iso ? byIso.get(iso) : null;
      if (c) list.push({ key: c.iso3, name: c.name, color: SLOTS[slot], world: false, values: toMap(mode === 'usd' ? c.usd : c.gdp) });
    });
    return list;
  }, [mode, picked, byIso, world]);

  const h = width < 640 ? 300 : 400;
  const m = { top: 18, right: width < 640 ? 84 : 128, bottom: 30, left: 52 };
  const innerW = Math.max(0, width - m.left - m.right);
  const innerH = h - m.top - m.bottom;

  const x = useMemo(() => scaleLinear().domain([y0, y1]).range([0, innerW]), [y0, y1, innerW]);
  const yMax = d3max(series.flatMap((s) => [...s.values.values()])) ?? 1;
  const y = useMemo(
    () =>
      scaleLinear()
        .domain([0, yMax * 1.06])
        .nice(5)
        .range([innerH, 0]),
    [yMax, innerH],
  );
  const fmtVal = mode === 'usd' ? fmtUsd : fmtPct;

  // d3-shape builds the SVG path strings; .defined() breaks the line where a year has no data.
  const pathFor = (values: Map<number, number>) =>
    d3line<number>()
      .defined((yr) => values.has(yr))
      .x((yr) => x(yr))
      .y((yr) => y(values.get(yr)!))(years) ?? '';
  const worldArea =
    mode === 'usd'
      ? (d3area<number>()
          .defined((yr) => series[0].values.has(yr))
          .x((yr) => x(yr))
          .y0(innerH)
          .y1((yr) => y(series[0].values.get(yr)!))(years) ?? '')
      : '';

  // Direct labels at each line's last point, nudged apart so they never overlap.
  const labels = useMemo(() => {
    const pts = series
      .map((s) => {
        const last = [...s.values.entries()].at(-1);
        return last ? { key: s.key, name: s.world ? 'World' : width < 640 ? (SHORT[s.name] ?? s.name) : s.name, color: s.color, ty: y(last[1]), value: last[1] } : null;
      })
      .filter(Boolean) as { key: string; name: string; color: string; ty: number; value: number }[];
    pts.sort((a, b) => a.ty - b.ty);
    for (let i = 1; i < pts.length; i++) pts[i].ty = Math.max(pts[i].ty, pts[i - 1].ty + 28);
    return pts;
  }, [series, y, width]);

  // Scroll-drawn reveal (Motion = full). One clip rectangle sweeps left → right, so every line and
  // the area reveal year by year in sync, and a marker rides the world line showing the year reached.
  // (Animating each path's dash instead would draw each line by its own length, out of step.)
  useIdleEffect(() => {
    const el = svg.current;
    if (!el || !width || motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    const clip = el.querySelector<SVGRectElement>('[data-clip]');
    const marker = el.querySelector<SVGGElement>('[data-marker]');
    const markerText = el.querySelector<SVGTextElement>('[data-marker-year]');
    const worldVals = series[0].values;
    // World value at a fractional year, interpolated only for placing the marker on the drawn line.
    const worldAt = (yr: number) => {
      const a = Math.floor(yr);
      const va = worldVals.get(a);
      const vb = worldVals.get(a + 1) ?? va;
      return va == null || vb == null ? null : va + (vb - va) * (yr - a);
    };
    const state = { w: 0 };
    clip?.setAttribute('width', '0'); // closed until scrolling opens it
    const ctx = gsap.context(() => {
      gsap.to(state, {
        w: innerW,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: 0.5 },
        onUpdate: () => {
          clip?.setAttribute('width', String(state.w + 4));
          if (!marker) return;
          const yr = x.invert(state.w);
          const v = worldAt(yr);
          if (v != null) marker.setAttribute('transform', `translate(${state.w},${y(v)})`);
          marker.style.opacity = state.w > 2 && state.w < innerW - 1 && v != null ? '1' : '0';
          if (markerText) markerText.textContent = String(Math.round(yr));
        },
      });
    }, el);
    return () => {
      ctx.revert();
      clip?.setAttribute('width', String(innerW + 4)); // everything visible again
    };
  }, [series, width, motion, x, y, innerW]);

  const hoverX = hoverYear != null ? x(hoverYear) : null;
  const onPointer = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const yr = Math.round(x.invert(e.clientX - r.left));
    setHoverYear(Math.min(y1, Math.max(y0, yr)));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setHoverYear((cur) => Math.min(y1, Math.max(y0, (cur ?? y1) + (e.key === 'ArrowLeft' ? -1 : 1))));
    } else if (e.key === 'Escape') setHoverYear(null);
  };

  const toggle = (iso: string) =>
    setPicked((cur) => {
      const at = cur.indexOf(iso);
      if (at >= 0) return cur.map((v, i) => (i === at ? null : v));
      const free = cur.indexOf(null);
      if (free >= 0) return cur.map((v, i) => (i === free ? iso : v));
      return cur; // three already picked: deselect one first
    });
  const full = picked.filter(Boolean).length >= 3;
  const src = sources[mode];
  const tooltipRows = hoverYear == null ? [] : series.map((s) => ({ ...s, v: s.values.get(hoverYear) })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));

  return (
    <div>
      {/* Controls: one row above the chart */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Measure" className="inline-grid grid-cols-2 border border-[var(--line-dark)]">
          {(['usd', 'gdp'] as Mode[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={mode === k}
              onClick={() => setMode(k)}
              className={cls('mono-sm px-3 py-2 transition-colors', mode === k ? 'bg-ink-1 text-paper' : 'text-[#3e423b] hover:text-ink-1')}
            >
              {k === 'usd' ? 'US$ (current)' : '% of GDP'}
            </button>
          ))}
        </div>
        <p className="mono-sm text-[#61655c]">Compare up to three of the ten largest spenders</p>
      </div>
      <div role="group" aria-label="Countries shown" className="mt-3 flex flex-wrap gap-2">
        <span className="mono-sm inline-flex items-center gap-2 border border-[var(--line-dark)] px-2.5 py-1.5 text-ink-1">
          <span className="h-[3px] w-4 rounded-full" style={{ background: WORLD_COLOR }} aria-hidden="true" /> World total
        </span>
        {countries.map((c) => {
          const slot = picked.indexOf(c.iso3);
          const on = slot >= 0;
          return (
            <button
              key={c.iso3}
              type="button"
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(c.iso3)}
              className={cls(
                'mono-sm inline-flex items-center gap-2 border px-2.5 py-1.5 transition-colors disabled:opacity-35',
                on ? 'border-ink-1 text-ink-1' : 'border-[var(--line-dark)] text-[#61655c] hover:text-ink-1',
              )}
            >
              <span className="h-[3px] w-4 rounded-full" style={{ background: on ? SLOTS[slot] : 'transparent', outline: on ? 'none' : '1px dashed #9a9c94' }} aria-hidden="true" />
              {c.name}
            </button>
          );
        })}
      </div>

      <div ref={wrap} className="relative mt-6" onKeyDown={onKey}>
        {width > 0 && (
          <svg
            ref={svg}
            width={width}
            height={h}
            tabIndex={0}
            role="img"
            aria-label={`Line chart of military expenditure, ${mode === 'usd' ? 'current US dollars' : 'share of GDP'}, ${y0}–${y1}: ${series.map((s) => s.name).join(', ')}. Use left and right arrow keys to read each year; the same data is in the table below.`}
            className="block overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-ink-1/40"
            onBlur={() => setHoverYear(null)}
          >
            <defs>
              <clipPath id={clipId}>
                {/* Starts fully open; the scroll effect narrows it to 0 and sweeps it open again. */}
                <rect data-clip x={-4} y={-40} width={innerW + 4} height={innerH + 44} />
              </clipPath>
            </defs>
            <g transform={`translate(${m.left},${m.top})`}>
              {/* Recessive grid and axes */}
              {y.ticks(5).map((t) => (
                <g key={t} transform={`translate(0,${y(t)})`}>
                  <line x2={innerW} stroke="rgba(17,22,18,.12)" />
                  <text x={-10} dy="0.32em" textAnchor="end" className="fill-[#61655c] font-mono text-[10.5px]">
                    {mode === 'usd' ? fmtAxisUsd(t) : `${t}%`}
                  </text>
                </g>
              ))}
              {x.ticks(width < 640 ? 4 : 8).map((t) => (
                <text key={t} x={x(t)} y={innerH + 22} textAnchor="middle" className="fill-[#61655c] font-mono text-[10.5px]">
                  {t}
                </text>
              ))}

              <g clipPath={`url(#${clipId})`}>
                {worldArea && <path d={worldArea} fill={WORLD_COLOR} opacity={0.07} />}
                {series.map((s) => (
                  <path key={s.key + mode} d={pathFor(s.values)} fill="none" stroke={s.color} strokeWidth={s.world ? 2.5 : 2} strokeLinejoin="round" strokeLinecap="round" />
                ))}
              </g>

              {/* Marker riding the tip of the world line while it draws */}
              <g data-marker style={{ opacity: 0 }} aria-hidden="true">
                <circle r={5} fill={WORLD_COLOR} stroke="#e9e8e0" strokeWidth={2} />
                <rect x={-22} y={-30} width={44} height={18} rx={2} fill={WORLD_COLOR} />
                <text data-marker-year y={-17} textAnchor="middle" className="fill-paper font-mono text-[10.5px]">
                  {y0}
                </text>
              </g>

              {/* Direct labels */}
              {labels.map((l) => (
                <g key={l.key} transform={`translate(${innerW + 10},${l.ty})`}>
                  <line x1={-8} x2={-2} stroke={l.color} strokeWidth={2} />
                  <text dy="0.32em" className="fill-ink-1 text-[12px] font-medium">
                    {l.name}
                  </text>
                  <text dy="1.55em" className="fill-[#61655c] font-mono text-[10px]">
                    {fmtVal(l.value)}
                  </text>
                </g>
              ))}

              {/* Crosshair */}
              {hoverX != null && (
                <g pointerEvents="none">
                  <line x1={hoverX} x2={hoverX} y2={innerH} stroke="rgba(17,22,18,.45)" strokeDasharray="3 3" />
                  {tooltipRows.map((r) => (r.v == null ? null : <circle key={r.key} cx={hoverX} cy={y(r.v)} r={4.5} fill={r.color} stroke="#e9e8e0" strokeWidth={2} />))}
                </g>
              )}
              <rect width={innerW} height={innerH} fill="transparent" onPointerMove={onPointer} onPointerLeave={() => setHoverYear(null)} />
            </g>
          </svg>
        )}
        {hoverYear != null && hoverX != null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-[190px] border border-[var(--line-dark)] bg-paper/95 p-3 shadow-[0_10px_30px_rgba(0,0,0,.12)]"
            style={{ left: Math.min(width - 200, Math.max(0, m.left + hoverX + 14)) }}
            role="status"
          >
            <p className="mono-sm text-[#61655c]">{hoverYear}</p>
            <ul className="mt-1.5 space-y-1">
              {tooltipRows.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-4 text-[13px] text-ink-1">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-[3px] w-3 rounded-full" style={{ background: r.color }} aria-hidden="true" />
                    {r.name}
                  </span>
                  <span className="font-mono tabular-nums">{r.v == null ? 'No data' : fmtVal(r.v)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="mono-sm mt-4 text-[#61655c]">
        {mode === 'usd' ? 'Current US dollars — not adjusted for inflation, so part of the rise is price growth. ' : 'Military expenditure as a share of each economy. '}
        Gaps = no figure published for that year. Source:{' '}
        <a href={src.url} className="link-u text-ink-1" target="_blank" rel="noopener noreferrer">
          {src.label}
        </a>{' '}
        ·{' '}
        <a href={src.licenceUrl} className="link-u" target="_blank" rel="noopener noreferrer">
          {src.licence}
        </a>
        {src.updated && ` · updated ${src.updated}`}
      </p>

      <details className="mt-4 border-t border-[var(--line-dark)] pt-3">
        <summary className="mono-sm cursor-pointer text-ink-1">View as table</summary>
        <div className="mt-3 max-h-[360px] overflow-auto" data-lenis-prevent>
          <table aria-describedby={tableId} className="w-full border-collapse text-left text-[13px]">
            <caption id={tableId} className="sr-only">
              Military expenditure, {mode === 'usd' ? 'current US dollars' : 'percent of GDP'}, {y0}–{y1}
            </caption>
            <thead className="sticky top-0 bg-paper">
              <tr>
                <th scope="col" className="mono-sm py-1.5 pr-4">
                  Year
                </th>
                {series.map((s) => (
                  <th key={s.key} scope="col" className="mono-sm py-1.5 pr-4 text-right">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...years].reverse().map((yr) => (
                <tr key={yr} className="border-t border-[var(--line-dark)]">
                  <th scope="row" className="py-1 pr-4 font-mono font-normal">
                    {yr}
                  </th>
                  {series.map((s) => (
                    <td key={s.key} className="py-1 pr-4 text-right font-mono tabular-nums">
                      {s.values.has(yr) ? fmtVal(s.values.get(yr)!) : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
