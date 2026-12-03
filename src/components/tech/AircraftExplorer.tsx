'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TechEntry } from '@/lib/types';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { cls } from '@/lib/format';

const ALL = 'All';

export function AircraftExplorer({ items, layout = 'rail' }: { items: TechEntry[]; layout?: 'rail' | 'grid' }) {
  const [cat, setCat] = useState(ALL);
  const [country, setCountry] = useState(ALL);
  const rail = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => [ALL, ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const countries = useMemo(() => [ALL, ...Array.from(new Set(items.map((i) => i.country))).sort()], [items]);
  const shown = items.filter((i) => (cat === ALL || i.category === cat) && (country === ALL || i.country === country));

  const scrollBy = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <div>
      <div className="wrap flex flex-col gap-5 border-y border-[var(--line)] py-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by aircraft category" className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:flex-wrap lg:px-0">
          {categories.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex min-w-0 items-center gap-3">
            <span className="mono-sm text-steel">Country</span>
            <select className="field !w-auto max-w-[11rem] !py-1.5 text-[14px]" value={country} onChange={(e) => setCountry(e.target.value)}>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <span className="mono-sm whitespace-nowrap text-sand" aria-live="polite">
            {shown.length} aircraft
          </span>
          {layout === 'rail' && (
            <span className="hidden gap-2 md:flex">
              <button type="button" onClick={() => scrollBy(-1)} className="chip !px-3" aria-label="Scroll gallery left">←</button>
              <button type="button" onClick={() => scrollBy(1)} className="chip !px-3" aria-label="Scroll gallery right">→</button>
            </span>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="wrap py-20">
          <p className="font-display text-3xl">No aircraft match those filters.</p>
          <button type="button" className="btn mt-6" onClick={() => (setCat(ALL), setCountry(ALL))}>Reset filters</button>
        </div>
      ) : (
        <div
          ref={rail}
          className={cls(
            layout === 'rail'
              ? 'hscroll flex snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--gutter)] py-8 scroll-px-[var(--gutter)]'
              : 'wrap grid gap-x-6 gap-y-12 py-12 sm:grid-cols-2 xl:grid-cols-3',
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((a, i) => (
              <motion.article
                layout
                key={a.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.55, ease: [0.2, 0.7, 0.1, 1] }}
                className={cls(
                  'group relative',
                  layout === 'rail' && (i % 3 === 0 ? 'w-[86vw] shrink-0 snap-start sm:w-[64vw] lg:w-[50vw]' : 'w-[72vw] shrink-0 snap-start sm:w-[44vw] lg:w-[27vw]'),
                  layout === 'grid' && i === 0 && shown.length > 2 && 'sm:col-span-2',
                )}
              >
                <Link href={`/technology/air/${a.slug}`} className="block" aria-label={`${a.name} — details`}>
                  <div className="relative overflow-hidden">
                    <Plate
                      id={a.image}
                      alt={a.name}
                      sizes="(min-width:1024px) 42vw, 84vw"
                      className={cls(
                        'w-full',
                        layout === 'rail' ? (i % 3 === 0 ? 'aspect-[16/10]' : 'aspect-[16/10] lg:aspect-[4/5] lg:h-auto') : 'aspect-[16/10]',
                        layout === 'grid' && i === 0 && shown.length > 2 && 'sm:aspect-[21/9]',
                      )}
                      imgClassName="transition-transform duration-[1200ms] ease-[cubic-bezier(.2,.7,.1,1)] group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-0/70 via-transparent to-transparent opacity-80" />
                    <span className="mono-sm absolute left-3 top-3 bg-ink-0/70 px-2 py-1 text-sand backdrop-blur-sm">{a.category}</span>
                  </div>
                </Link>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <h3 className={cls('font-display leading-none', layout === 'rail' && i % 3 === 0 ? 'text-[clamp(32px,3.2vw,56px)]' : 'text-[clamp(26px,2vw,36px)]')}>
                      <Link href={`/technology/air/${a.slug}`} className="link-u">{a.name}</Link>
                    </h3>
                    <p className="mono-sm mt-3 text-steel">
                      {a.country} · {a.milestone}
                      {a.manufacturer && <> · {a.manufacturer}</>}
                    </p>
                  </div>
                  <BookmarkButton id={`tech:${a.slug}`} label={a.name} className="mt-1 shrink-0" />
                </div>
                <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-sand">{a.summary}</p>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
