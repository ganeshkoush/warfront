'use client';

import { useMemo, useState } from 'react';
import type { CountryData } from '@/lib/types';
import { usdShort, num, cls } from '@/lib/format';
import Link from 'next/link';
import { SIPRI_ESTIMATE, countryHref } from '@/data/countries';

type Key = 'name' | 'spend' | 'gdp' | 'personnel';

/** Sortable, filterable table of every country with data. */
export function RankingTable({ rows }: { rows: CountryData[] }) {
  const [key, setKey] = useState<Key>('spend');
  const [dir, setDir] = useState<1 | -1>(-1);
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('all');
  const [limit, setLimit] = useState(25);
  const latestYear = useMemo(() => Math.max(...rows.map((r) => r.spendGdp?.year ?? 0)), [rows]);
  const regions = useMemo(() => Array.from(new Set(rows.map((r) => r.region))).sort(), [rows]);

  const val = (r: CountryData, k: Key): number | string => {
    if (k === 'name') return r.name;
    if (k === 'spend') return r.spendUsd?.value ?? -1;
    if (k === 'gdp') return r.spendGdp?.value ?? -1;
    return r.personnel?.value ?? -1;
  };
  const sorted = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((r) => (region === 'all' || r.region === region) && (!s || r.name.toLowerCase().includes(s)))
      .sort((a, b) => {
        const x = val(a, key), y = val(b, key);
        return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * dir;
      });
  }, [rows, key, dir, q, region]);

  const head = (k: Key, label: string, right = false) => (
    <th scope="col" className={cls('py-3 font-normal', right && 'text-right')} aria-sort={key === k ? (dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        className={cls('mono-sm inline-flex items-center gap-1 hover:text-paper', key === k ? 'text-paper' : 'text-steel')}
        onClick={() => (key === k ? setDir((d) => (d === 1 ? -1 : 1)) : (setKey(k), setDir(k === 'name' ? 1 : -1)))}
      >
        {label} <span aria-hidden="true">{key === k ? (dir === 1 ? '↑' : '↓') : '↕'}</span>
      </button>
    </th>
  );

  return (
    <div>
      <div className="flex flex-col gap-4 border-y border-[var(--line)] py-4 md:flex-row md:items-end">
        <label className="md:w-72">
          <span className="mono-sm text-steel">Filter by name</span>
          <input type="search" className="field !py-1.5 text-[15px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Brazil" />
        </label>
        <label>
          <span className="mono-sm text-steel">Region</span>
          <select className="field !py-1.5 text-[15px]" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="all">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
        <span className="mono-sm text-sand md:ml-auto" aria-live="polite">{sorted.length} countries</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <caption className="sr-only">Military expenditure, share of GDP and personnel by country</caption>
          <thead className="border-b border-[var(--line)]">
            <tr>
              <th scope="col" className="mono-sm w-12 py-3 font-normal text-steel">#</th>
              {head('name', 'Country')}
              {head('spend', 'Expenditure (US$)', true)}
              {head('gdp', '% GDP', true)}
              {head('personnel', 'Personnel', true)}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, limit).map((r, i) => (
              <tr key={r.iso3} className="border-b border-[var(--line)] transition-colors hover:bg-ink-2">
                <td className="mono-sm py-3 text-steel">{i + 1}</td>
                <td className="py-3">
                  <Link href={countryHref(r.iso3)} className="link-u text-[15px]">{r.name}</Link>
                  <span className="mono-sm ml-2 hidden text-steel sm:inline">{r.region}</span>
                </td>
                <td className="py-3 text-right tabular-nums">
                  {r.spendUsd ? usdShort(r.spendUsd.value) : '—'}
                  {SIPRI_ESTIMATE.has(r.iso3) && <span className="text-alert"> *</span>}
                  {r.spendUsd && <span className={cls('mono-sm ml-2', r.spendUsd.year < latestYear ? 'text-alert' : 'text-steel')}>{r.spendUsd.year}</span>}
                </td>
                <td className="py-3 text-right tabular-nums">
                  {r.spendGdp ? `${r.spendGdp.value.toFixed(1)}%` : '—'}
                  {r.spendGdp && r.spendGdp.year < latestYear && <span className="mono-sm ml-2 text-alert" title="Older figure — most recent available">{r.spendGdp.year}</span>}
                </td>
                <td className="py-3 text-right tabular-nums text-sand">{r.personnel ? num(r.personnel.value) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > limit && (
        <button type="button" className="btn mt-6" onClick={() => setLimit((l) => l + 50)}>
          Show more ({sorted.length - limit} remaining)
        </button>
      )}
      <p className="mono-sm mt-4 text-steel">* SIPRI estimate. Personnel figures are IISS estimates for 2020 and include paramilitary forces. — = no data.</p>
    </div>
  );
}
