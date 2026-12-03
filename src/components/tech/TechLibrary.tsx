'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { Domain, TechEntry } from '@/lib/types';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { cls } from '@/lib/format';

const DOMAIN_LABEL: Record<Domain, string> = { air: 'Air', naval: 'Naval', land: 'Land', systems: 'Technology' };
const DOMAINS = ['air', 'naval', 'land', 'systems'] as const;
type View = 'cards' | 'list';
type Sort = 'year' | 'name' | 'newest';

export function searchTech(items: TechEntry[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return items;
  const terms = s.split(/\s+/);
  return items.filter((t) => {
    const hay = `${t.name} ${t.category} ${t.country} ${t.manufacturer ?? ''} ${t.summary} ${t.milestone} ${t.year}`.toLowerCase();
    return terms.every((x) => hay.includes(x));
  });
}

/** "France / Italy" → ["France", "Italy"]: multinational entries count for each partner. */
const countriesOf = (t: TechEntry) => t.country.split(/\s*\/\s*/).filter(Boolean);

/**
 * Searchable library with domain, category and country filters, sort, and a cards / list view.
 * Every choice is kept in the address (?q=&d=&cat=&c=&sort=&view=), so a filtered view can be shared,
 * bookmarked and restored with the back button.
 */
export function TechLibrary({ items }: { items: TechEntry[] }) {
  const params = useSearchParams();
  const [q, setQ] = useState(() => params.get('q') ?? '');
  const [domain, setDomain] = useState<Domain | 'all'>(() => (DOMAINS as readonly string[]).includes(params.get('d') ?? '') ? (params.get('d') as Domain) : 'all');
  const [cat, setCat] = useState(() => params.get('cat') ?? 'all');
  const [country, setCountry] = useState(() => params.get('c') ?? 'all');
  const [sort, setSort] = useState<Sort>(() => (['year', 'name', 'newest'].includes(params.get('sort') ?? '') ? (params.get('sort') as Sort) : 'year'));
  const [view, setView] = useState<View>(() => (params.get('view') === 'list' ? 'list' : 'cards'));

  // Keep the address in step (replaceState: no new history entry per keystroke, no server round trip).
  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (domain !== 'all') p.set('d', domain);
    if (cat !== 'all') p.set('cat', cat);
    if (country !== 'all') p.set('c', country);
    if (sort !== 'year') p.set('sort', sort);
    if (view !== 'cards') p.set('view', view);
    const qs = p.toString();
    const next = `${window.location.pathname}${qs ? `?${qs}#library` : window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, '', next);
  }, [q, domain, cat, country, sort, view]);

  const searched = useMemo(() => searchTech(items, q), [items, q]);
  const domainCount = (d: Domain | 'all') => searched.filter((i) => (d === 'all' || i.domain === d) && (country === 'all' || countriesOf(i).includes(country))).length;
  const inDomain = useMemo(() => searched.filter((i) => domain === 'all' || i.domain === domain), [searched, domain]);
  const cats = useMemo(() => Array.from(new Set(items.filter((i) => domain === 'all' || i.domain === domain).map((i) => i.category))).sort(), [items, domain]);
  const countries = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((i) => countriesOf(i).forEach((c) => m.set(c, (m.get(c) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);
  const shown = useMemo(() => {
    const r = inDomain.filter((i) => (cat === 'all' || i.category === cat) && (country === 'all' || countriesOf(i).includes(country)));
    return [...r].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'newest' ? b.year - a.year : a.year - b.year));
  }, [inDomain, cat, country, sort]);

  const filtered = Boolean(q.trim()) || domain !== 'all' || cat !== 'all' || country !== 'all';
  const reset = () => {
    setQ('');
    setDomain('all');
    setCat('all');
    setCountry('all');
  };

  return (
    <div>
      <div className="grid gap-6 border-y border-[var(--line)] py-6 lg:grid-cols-12 lg:items-end">
        <label className="block lg:col-span-5">
          <span className="mono-sm text-steel">Search the library</span>
          <input type="search" className="field mt-1 font-display !text-[28px]" placeholder="e.g. submarine, 1916, Sweden, radar" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="lg:col-span-7">
          <div role="group" aria-label="Domain" className="flex flex-wrap gap-2">
            {(['all', ...DOMAINS] as const).map((d) => (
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
                {d === 'all' ? 'All domains' : DOMAIN_LABEL[d]} <span className="opacity-60">{domainCount(d)}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
            <label className="flex items-center gap-2">
              <span className="mono-sm text-steel">Category</span>
              <select className="field !w-auto !py-1 text-[14px]" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="all">All</option>
                {cats.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="mono-sm text-steel">Country</span>
              <select className="field !w-auto max-w-[12rem] !py-1 text-[14px]" value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="all">All</option>
                {countries.map(([c, n]) => (
                  <option key={c} value={c}>
                    {c} ({n})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="mono-sm text-steel">Sort</span>
              <select className="field !w-auto !py-1 text-[14px]" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="year">Oldest first</option>
                <option value="newest">Newest first</option>
                <option value="name">A–Z</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 py-4">
        <p className="mono-sm text-sand" aria-live="polite">
          {shown.length} {shown.length === 1 ? 'entry' : 'entries'}
          {filtered && (
            <button type="button" onClick={reset} className="link-u ml-4 text-steel hover:text-paper">
              Reset filters ✕
            </button>
          )}
        </p>
        <div role="group" aria-label="View" className="inline-grid grid-cols-2 border border-[var(--line)]">
          {(['cards', 'list'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cls('mono-sm px-3 py-1.5 transition-colors', view === v ? 'bg-signal text-ink-0' : 'text-sand hover:text-paper')}>
              {v === 'cards' ? 'Cards' : 'List'}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="py-16">
          <p className="font-display text-3xl">Nothing in the archive matches{q.trim() ? ` “${q.trim()}”` : ' these filters'}.</p>
          <p className="mt-2 text-sand">Try a broader term, another country, or a year.</p>
          <button type="button" className="btn mt-6" onClick={reset}>
            Clear search and filters
          </button>
        </div>
      ) : view === 'cards' ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((t) => (
            <li key={t.slug} className="lib-card group relative overflow-hidden border border-[var(--line)] bg-ink-0">
              <Link href={`/technology/${t.domain}/${t.slug}`} className="block" data-cursor="card" data-cursor-label="Open">
                <div className="relative">
                  <Plate id={t.image} alt="" sizes="(min-width:1280px) 25vw, (min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="aspect-[4/3]" imgClassName="transition-transform duration-[900ms] ease-[cubic-bezier(.2,.7,.1,1)] group-hover:scale-[1.06]" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-0 via-ink-0/10 to-transparent" />
                  <span className="mono-sm absolute left-3 top-3 bg-ink-0/80 px-2 py-0.5 tabular-nums text-signal backdrop-blur-sm">{t.year}</span>
                  <span className="mono-sm absolute right-3 top-3 bg-ink-0/80 px-2 py-0.5 text-sand backdrop-blur-sm">{DOMAIN_LABEL[t.domain]}</span>
                </div>
                <div className="p-4 pb-5">
                  <p className="font-display text-[24px] leading-[1.05] text-paper transition-colors group-hover:text-signal">{t.name}</p>
                  <p className="mono-sm mt-2 truncate text-steel">
                    {t.category} · {t.country}
                  </p>
                </div>
              </Link>
              <BookmarkButton id={`tech:${t.slug}`} label={t.name} compact className="absolute bottom-4 right-3" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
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
