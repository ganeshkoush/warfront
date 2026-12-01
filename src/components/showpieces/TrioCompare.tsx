'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { TrioJet } from '@/data/fighters';
import { cls } from '@/lib/format';

/** Fixed per aircraft (never by rank). Dark-surface categorical steps, validated with the dataviz script. */
const COLOR: Record<string, string> = {
  'hal-tejas': '#3987e5',
  'dassault-rafale': '#d95926',
  'saab-jas-39-gripen': '#199e70',
};

const METRICS: { key: keyof TrioJet; label: string; unit: string; fmt: (v: number) => string }[] = [
  { key: 'length', label: 'Length', unit: 'm', fmt: (v) => v.toFixed(v % 1 ? 2 : 1).replace(/0$/, '') },
  { key: 'span', label: 'Wingspan', unit: 'm', fmt: (v) => v.toFixed(1) },
  { key: 'mtow', label: 'Max take-off weight', unit: 't', fmt: (v) => (v / 1000).toFixed(1) },
  { key: 'thrust', label: 'Thrust with afterburner, all engines', unit: 'kN', fmt: (v) => String(v) },
  { key: 'mach', label: 'Top speed', unit: 'Mach', fmt: (v) => v.toFixed(1) },
];

/**
 * A generic tailless-delta outline scaled to a published length and wingspan. It is a schematic
 * (all three are deltas, two with canards) — the page says so — not each aircraft's true planform.
 */
function delta(L: number, S: number, cx: number) {
  const h = S / 2;
  const pts: [number, number][] = [
    [0, 0],
    [0.045 * S, 0.12 * L],
    [0.075 * S, 0.34 * L],
    [h, 0.9 * L],
    [h, 0.955 * L],
    [0.07 * S, 0.955 * L],
    [0.05 * S, L],
  ];
  const right = pts.map(([x, y]) => `${cx + x},${y}`);
  const left = pts
    .slice(1)
    .reverse()
    .map(([x, y]) => `${cx - x},${y}`);
  return [...right, ...left].join(' ');
}

export function TrioCompare({ jets, current }: { jets: TrioJet[]; current: string }) {
  const [focus, setFocus] = useState<string | null>(null);
  const active = focus ?? current;
  const maxL = Math.max(...jets.map((j) => j.length));
  const maxS = Math.max(...jets.map((j) => j.span));
  const pad = 1.2;
  const W = maxS + pad * 2;
  const H = maxL + pad * 2 + 1.6;
  const cx = W / 2;
  // Draw the current aircraft last so it sits on top.
  const order = [...jets].sort((a, b) => (a.slug === active ? 1 : 0) - (b.slug === active ? 1 : 0));

  return (
    <section className="border-t border-[var(--line)] bg-ink-1 py-[clamp(56px,8vw,112px)]" aria-labelledby="trio-h">
      <div className="wrap">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="mono text-steel">Side by side</p>
            <h2 id="trio-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">
              Three deltas
            </h2>
          </div>
          <p className="max-w-[56ch] text-[15px] leading-relaxed text-sand md:col-span-6 md:col-start-7 md:self-end">
            Tejas, Rafale and Gripen all use a delta wing, but they were built for different jobs: a light fighter to replace an ageing fleet, a twin-engine aircraft able to fly from a carrier, and a light fighter for dispersed road bases. Published figures for the Tejas Mk 1A, Rafale C and Gripen C.
          </p>
        </div>

        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3" aria-label="Aircraft">
          {jets.map((j) => (
            <li key={j.slug}>
              <Link
                href={`/technology/air/${j.slug}`}
                onPointerEnter={() => setFocus(j.slug)}
                onPointerLeave={() => setFocus(null)}
                onFocus={() => setFocus(j.slug)}
                onBlur={() => setFocus(null)}
                aria-current={j.slug === current ? 'page' : undefined}
                className={cls('mono-sm flex items-center gap-2 transition-opacity', j.slug === active ? 'text-paper' : 'text-steel')}
              >
                <span aria-hidden="true" className="inline-block h-[10px] w-[10px] rounded-full" style={{ background: COLOR[j.slug] }} />
                {j.short} <span className="text-steel">{j.variant}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-8 grid gap-12 lg:grid-cols-12">
          <figure className="lg:col-span-5">
            <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-[420px]" role="img" aria-label={`Outlines to scale: ${jets.map((j) => `${j.short} ${j.length} m long, ${j.span} m span`).join('; ')}.`}>
              <g transform={`translate(0 ${pad})`}>
                {order.map((j) => {
                  const on = j.slug === active;
                  return (
                    <polygon
                      key={j.slug}
                      points={delta(j.length, j.span, cx)}
                      fill={on ? COLOR[j.slug] : 'none'}
                      fillOpacity={on ? 0.16 : 0}
                      stroke={COLOR[j.slug]}
                      strokeWidth={on ? 0.09 : 0.06}
                      strokeOpacity={on ? 1 : 0.55}
                      strokeLinejoin="round"
                      style={{ transition: 'fill-opacity .4s, stroke-opacity .4s' }}
                    />
                  );
                })}
              </g>
              {/* 5 m scale bar */}
              <g transform={`translate(${pad} ${H - 0.7})`} className="text-steel">
                <line x1={0} x2={5} y1={0} y2={0} stroke="currentColor" strokeWidth={0.06} />
                <line x1={0} x2={0} y1={-0.25} y2={0.25} stroke="currentColor" strokeWidth={0.06} />
                <line x1={5} x2={5} y1={-0.25} y2={0.25} stroke="currentColor" strokeWidth={0.06} />
                <text x={5.4} y={0.22} fontSize={0.62} fill="currentColor" className="font-mono">
                  5 m
                </text>
              </g>
            </svg>
            <figcaption className="mono-sm mt-4 leading-relaxed text-steel">
              Same scale, noses aligned. A generic delta outline drawn to each aircraft’s published length and wingspan — not its true planform.
            </figcaption>
          </figure>

          <div className="space-y-8 lg:col-span-6 lg:col-start-7">
            {METRICS.map((m) => {
              const max = Math.max(...jets.map((j) => j[m.key] as number)) * 1.08;
              return (
                <div key={m.key}>
                  <p className="mono-sm text-steel">
                    {m.label} <span className="opacity-70">({m.unit})</span>
                  </p>
                  <ul className="mt-2 space-y-[2px]">
                    {jets.map((j) => {
                      const v = j[m.key] as number;
                      const on = j.slug === active;
                      return (
                        <li
                          key={j.slug}
                          className="grid grid-cols-[4.5rem_1fr] items-center gap-3"
                          onPointerEnter={() => setFocus(j.slug)}
                          onPointerLeave={() => setFocus(null)}
                        >
                          <span className={cls('mono-sm', on ? 'text-paper' : 'text-steel')}>{j.short}</span>
                          <span className="flex min-w-0 items-center gap-2 py-[3px]">
                            <span
                              className="block h-[12px] rounded-r-[4px] transition-opacity duration-300"
                              style={{ width: `${(v / max) * 100}%`, background: COLOR[j.slug], opacity: on ? 1 : 0.45 }}
                            />
                            <span className={cls('mono-sm shrink-0 tabular-nums', on ? 'text-paper' : 'text-steel')}>{m.fmt(v)}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            <details className="border-t border-[var(--line)] pt-4">
              <summary className="mono-sm cursor-pointer text-sand hover:text-paper">Show as a table</summary>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[30rem] text-left text-[14px]">
                  <thead className="mono-sm text-steel">
                    <tr>
                      <th scope="col" className="py-2 pr-4 font-normal">Aircraft</th>
                      {METRICS.map((m) => (
                        <th key={m.key} scope="col" className="py-2 pr-4 font-normal">
                          {m.label.split(',')[0]} ({m.unit})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {jets.map((j) => (
                      <tr key={j.slug} className="border-t border-[var(--line)]">
                        <th scope="row" className="py-2 pr-4 font-normal">
                          {j.short} {j.variant}
                        </th>
                        {METRICS.map((m) => (
                          <td key={m.key} className="py-2 pr-4 tabular-nums">
                            {m.fmt(j[m.key] as number)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
            <p className="mono-sm leading-relaxed text-steel">
              Sources: specifications sections of the Wikipedia articles on each aircraft (citing Dassault Aviation, Saab, ADA/DRDO, HAL and Jane’s), read {'1 Dec 2026'}. Thrust is the afterburning rating per engine × number of engines.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
