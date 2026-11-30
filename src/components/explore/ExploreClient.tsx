'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { TECH } from '@/data/tech';
import { ARTICLES } from '@/data/articles';
import { ERAS } from '@/data/history';
import { COUNTRIES, countryHref } from '@/data/countries';
import { useBookmarks } from '@/lib/bookmarks';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { usdShort, cls } from '@/lib/format';

interface Result {
  key: string; // bookmark key or unique id
  kind: 'Technology' | 'Article' | 'History' | 'Country';
  title: string;
  meta: string;
  href: string;
  image?: string;
  text: string;
  bookmarkable: boolean;
}

const INDEX: Result[] = [
  ...TECH.map<Result>((t) => ({
    key: `tech:${t.slug}`,
    kind: 'Technology',
    title: t.name,
    meta: `${t.category} · ${t.country} · ${t.milestone}`,
    href: `/technology/${t.domain}/${t.slug}`,
    image: t.image,
    text: `${t.name} ${t.category} ${t.country} ${t.manufacturer ?? ''} ${t.summary} ${t.significance} ${t.milestone}`,
    bookmarkable: true,
  })),
  ...ARTICLES.map<Result>((a) => ({
    key: `article:${a.slug}`,
    kind: 'Article',
    title: a.title,
    meta: `${a.category} · ${a.readMinutes} min read`,
    href: `/articles/${a.slug}`,
    image: a.image,
    text: `${a.title} ${a.dek} ${a.category} ${a.body.map((b) => b.paragraphs.join(' ')).join(' ')}`,
    bookmarkable: true,
  })),
  ...ERAS.flatMap<Result>((e) =>
    e.events.map((ev) => ({
      key: `history:${e.id}:${ev.title}`,
      kind: 'History' as const,
      title: `${ev.title} (${ev.date})`,
      meta: `${e.name} · ${e.span}`,
      href: `/history#${e.id}`,
      image: e.image,
      text: `${ev.title} ${ev.date} ${ev.text} ${e.name}`,
      bookmarkable: false,
    })),
  ),
  ...Object.values(COUNTRIES).map<Result>((c) => ({
    key: `country:${c.iso3}`,
    kind: 'Country',
    title: c.name,
    meta: `${c.region}${c.spendUsd ? ` · ${usdShort(c.spendUsd.value)} (${c.spendUsd.year})` : ''}`,
    href: countryHref(c.iso3),
    text: `${c.name} ${c.iso3} ${c.region}`,
    bookmarkable: true,
  })),
];

const KINDS = ['All', 'Technology', 'Article', 'History', 'Country'] as const;

export function ExploreClient() {
  const params = useSearchParams();
  const t = params.get('tab') === 'saved' ? 'saved' : 'search';
  return <ExploreInner key={t + (params.get('q') ?? '')} initialTab={t} initialQ={params.get('q') ?? ''} />;
}

function ExploreInner({ initialTab, initialQ }: { initialTab: 'search' | 'saved'; initialQ: string }) {
  const [q, setQ] = useState(initialQ);
  const [kind, setKind] = useState<(typeof KINDS)[number]>('All');
  const [tab, setTab] = useState<'search' | 'saved'>(initialTab);
  const { items, clear } = useBookmarks();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialTab !== 'saved') input.current?.focus({ preventScroll: true });
  }, [initialTab]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const terms = s.split(/\s+/);
    return INDEX.filter((r) => (kind === 'All' || r.kind === kind) && terms.every((t) => r.text.toLowerCase().includes(t)))
      .map((r) => ({ r, score: r.title.toLowerCase().includes(s) ? 2 : 1 }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.r)
      .slice(0, 60);
  }, [q, kind]);

  const saved = useMemo(() => items.map((k) => INDEX.find((r) => r.key === k)).filter(Boolean) as Result[], [items]);

  const suggestions = ['submarine', 'radar', '1916', 'Sweden', 'stealth', 'helicopter', 'Cold War', 'India'];

  const list = (rows: Result[]) => (
    <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
      {rows.map((r) => (
        <li key={r.key} className="group grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 py-4 sm:grid-cols-[6rem_7rem_1fr_auto] sm:gap-6">
          {r.image ? (
            <Plate id={r.image} alt="" sizes="6rem" className="aspect-[4/3]" />
          ) : (
            <span className="flex aspect-[4/3] items-center justify-center bg-ink-2 font-display text-2xl text-olive">{r.title.slice(0, 2)}</span>
          )}
          <span className="mono-sm hidden text-signal sm:block">{r.kind}</span>
          <div className="min-w-0">
            <Link href={r.href} className="link-u font-display text-[clamp(20px,1.8vw,28px)] leading-tight">{r.title}</Link>
            <p className="mono-sm mt-1 truncate text-steel"><span className="sm:hidden">{r.kind} · </span>{r.meta}</p>
          </div>
          {r.bookmarkable ? <BookmarkButton id={r.key} label={r.title} compact /> : <span />}
        </li>
      ))}
    </ul>
  );

  return (
    <div>
      <div role="tablist" aria-label="Explore" className="flex gap-6 border-b border-[var(--line)]">
        {(['search', 'saved'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cls('mono -mb-px border-b-2 py-3 transition-colors', tab === t ? 'border-signal text-paper' : 'border-transparent text-steel hover:text-paper')}
          >
            {t === 'search' ? 'Search' : `Saved (${saved.length})`}
          </button>
        ))}
      </div>

      {tab === 'search' ? (
        <div role="tabpanel" className="pt-10">
          <label className="block">
            <span className="sr-only">Search WARFRONT</span>
            <input
              ref={input}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search aircraft, ships, eras, countries…"
              className="field font-display !text-[clamp(32px,5vw,72px)] !leading-tight"
            />
          </label>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {KINDS.map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>
            ))}
            {q && <span className="mono-sm ml-auto text-sand" aria-live="polite">{results.length} results</span>}
          </div>
          <div className="mt-10">
            {!q ? (
              <div>
                <p className="mono-sm text-steel">Try</p>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                  {suggestions.map((s) => (
                    <button key={s} type="button" onClick={() => setQ(s)} className="link-u font-display text-[28px] text-sand hover:text-paper">{s}</button>
                  ))}
                </div>
              </div>
            ) : results.length ? (
              list(results)
            ) : (
              <p className="font-display text-3xl text-sand">Nothing matches “{q}”. Try a broader term.</p>
            )}
          </div>
        </div>
      ) : (
        <div role="tabpanel" className="pt-10">
          {saved.length === 0 ? (
            <div className="max-w-xl">
              <p className="font-display text-[clamp(32px,3vw,48px)] leading-tight">Your archive is empty.</p>
              <p className="mt-4 text-sand">Use the ribbon icon on any aircraft, vessel, system, country dossier or article to save it here. Saved items stay in this browser only — nothing is sent to a server.</p>
              <button type="button" className="btn mt-8" onClick={() => setTab('search')}>Start exploring</button>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-center justify-between">
                <p className="mono-sm text-steel">Stored locally in this browser</p>
                <button type="button" className="mono-sm link-u text-alert" onClick={() => window.confirm('Remove all saved items?') && clear()}>Clear all</button>
              </div>
              {list(saved)}
            </>
          )}
        </div>
      )}
    </div>
  );
}
