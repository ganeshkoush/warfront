'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Domain, TechEntry } from '@/lib/types';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { cls } from '@/lib/format';

const DOMAIN_LABEL: Record<Domain, string> = { air: 'Air', naval: 'Naval', land: 'Land', systems: 'Technology' };

export function searchTech(items: TechEntry[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return items;
  const terms = s.split(/\s+/);
  return items.filter((t) => {
    const hay = `${t.name} ${t.category} ${t.country} ${t.manufacturer ?? ''} ${t.summary} ${t.milestone}`.toLowerCase();
    return terms.every((x) => hay.includes(x));
  });
}

/** Searchable military technology library with domain + category filters and sort. */
export function TechLibrary({ items }: { items: TechEntry[] }) {
  const [q, setQ] = useState('');
  const [domain, setDomain] = useState<Domain | 'all'>('all');
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState<'year' | 'name'>('year');

  const cats = useMemo(
    () => Array.from(new Set(items.filter((i) => domain === 'all' || i.domain === domain).map((i) => i.category))).sort(),
    [items, domain],
  );
  const shown = useMemo(() => {
    const r = searchTech(items, q).filter((i) => (domain === 'all' || i.domain === domain) && (cat === 'all' || i.category === cat));
    return [...r].sort((a, b) => (sort === 'year' ? a.year - b.year : a.name.localeCompare(b.name)));
  }, [items, q, domain, cat, sort]);

  return (
    <div>
      <div className="grid gap-6 border-y border-[var(--line)] py-6 lg:grid-cols-12 lg:items-end">
        <label className="block lg:col-span-5">
          <span className="mono-sm text-steel">Search the library</span>
          <input
            type="search"
            className="field mt-1 font-display !text-[28px]"
            placeholder="e.g. submarine, 1916, Sweden, radar"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="lg:col-span-7">
          <div role="group" aria-label="Domain" className="flex flex-wrap gap-2">
            {(['all', 'air', 'naval', 'land', 'systems'] as const).map((d) => (
              <button
                key={d}
                type="button"
                className="chip"
                aria-pressed={domain === d}
                onClick={() => {
                  setDomain(d);
                  setCat('all');
                }}
              >
                {d === 'all' ? 'All domains' : DOMAIN_LABEL[d]}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <span className="mono-sm text-steel">Category</span>
              <select className="field !w-auto !py-1 text-[14px]" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="all">All</option>
                {cats.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="mono-sm text-steel">Sort</span>
              <select className="field !w-auto !py-1 text-[14px]" value={sort} onChange={(e) => setSort(e.target.value as 'year' | 'name')}>
                <option value="year">Chronological</option>
                <option value="name">A–Z</option>
              </select>
            </label>
            <span className="mono-sm ml-auto text-sand" aria-live="polite">{shown.length} entries</span>
          </div>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="py-16">
          <p className="font-display text-3xl">Nothing in the archive matches “{q}”.</p>
          <p className="mt-2 text-sand">Try a broader term, a country, or a year.</p>
          <button type="button" className="btn mt-6" onClick={() => (setQ(''), setDomain('all'), setCat('all'))}>Clear search</button>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {shown.map((t) => (
            <li key={t.slug} className="group grid grid-cols-[5rem_1fr_auto] items-center gap-4 py-4 sm:grid-cols-[7rem_4rem_1fr_12rem_auto] sm:gap-6">
              <Link href={`/technology/${t.domain}/${t.slug}`} tabIndex={-1} aria-hidden="true">
                <Plate id={t.image} alt="" sizes="7rem" className="aspect-[4/3]" imgClassName="transition-transform duration-700 group-hover:scale-110" />
              </Link>
              <span className="mono-sm hidden tabular-nums text-signal sm:block">{t.year}</span>
              <div className="min-w-0">
                <Link href={`/technology/${t.domain}/${t.slug}`} className="link-u font-display text-[clamp(22px,2vw,30px)] leading-tight">
                  {t.name}
                </Link>
                <p className="mono-sm mt-1 truncate text-steel">
                  <span className="sm:hidden">{t.year} · </span>
                  {DOMAIN_LABEL[t.domain]} · {t.category}
                </p>
              </div>
              <span className="mono-sm hidden text-sand sm:block">{t.country}</span>
              <BookmarkButton id={`tech:${t.slug}`} label={t.name} compact className={cls('justify-self-end')} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
