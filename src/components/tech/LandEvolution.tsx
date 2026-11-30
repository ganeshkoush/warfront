'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { TechEntry } from '@/lib/types';
import { Plate, Credit } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { cls } from '@/lib/format';

const ALL = 'All';

/** Engineering split: sticky photograph on the left crossfades as a chronological list scrolls on the right. */
export function LandEvolution({ items }: { items: TechEntry[] }) {
  const [cat, setCat] = useState(ALL);
  const cats = useMemo(() => [ALL, ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const shown = useMemo(() => items.filter((i) => cat === ALL || i.category === cat).sort((a, b) => a.year - b.year), [items, cat]);
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [shown]);

  const cur = shown[active] ?? shown[0];

  return (
    <div className="wrap">
      <div role="group" aria-label="Filter land systems" className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto border-y border-[var(--line)] px-[var(--gutter)] py-4">
        {cats.map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => (setCat(c), setActive(0))}>
            {c}
          </button>
        ))}
      </div>
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="hidden lg:col-span-6 lg:block">
          <div className="sticky top-[calc(var(--nav-h)+24px)] py-10">
            <div className="relative aspect-[4/3] overflow-hidden">
              {/* Stacked plates crossfaded with CSS opacity: cheap, compositor-driven, never out of sync with the list */}
              {shown.map((v, i) => (
                <div
                  key={v.slug}
                  aria-hidden={i !== active}
                  className={cls(
                    'absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(.2,.7,.1,1)]',
                    i === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0',
                  )}
                >
                  <Plate id={v.image} alt={i === active ? v.name : ''} sizes="50vw" className="h-full w-full" />
                </div>
              ))}
              {cur && (
                <span className="display pointer-events-none absolute bottom-2 right-4 text-[clamp(80px,9vw,160px)] leading-none text-paper/85 mix-blend-overlay">
                  {cur.year}
                </span>
              )}
            </div>
            {cur && <Credit id={cur.image} label={cur.name} className="mt-3" />}
            <div className="mt-6 h-px w-full bg-[var(--line)]">
              <div className="h-px bg-signal transition-[width] duration-700" style={{ width: `${((active + 1) / Math.max(shown.length, 1)) * 100}%` }} />
            </div>
            <p className="mono-sm mt-2 text-steel">
              {String(active + 1).padStart(2, '0')} / {String(shown.length).padStart(2, '0')} — scroll to advance
            </p>
          </div>
        </div>

        <ol className="lg:col-span-6 lg:py-10">
          {shown.map((v, i) => (
            <li
              key={v.slug}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-i={i}
              className={cls('border-b border-[var(--line)] py-8 transition-opacity duration-500 lg:min-h-[52vh] lg:py-12', i === active ? 'lg:opacity-100' : 'lg:opacity-35')}
            >
              <div className="lg:hidden">
                <Plate id={v.image} alt={v.name} sizes="100vw" className="mb-5 aspect-[16/10]" />
              </div>
              <p className="mono-sm text-signal">{v.milestone}</p>
              <div className="mt-2 flex items-start justify-between gap-4">
                <h3 className="font-display text-[clamp(32px,3vw,52px)] leading-none">
                  <Link href={`/technology/land/${v.slug}`} className="link-u">{v.name}</Link>
                </h3>
                <BookmarkButton id={`tech:${v.slug}`} label={v.name} className="mt-2 shrink-0" />
              </div>
              <p className="mono-sm mt-3 text-steel">{v.category} · {v.country}{v.manufacturer && ` · ${v.manufacturer}`}</p>
              <p className="mt-4 max-w-[58ch] text-[16px] leading-relaxed text-sand">{v.significance}</p>
              <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                {v.specs.map((s) => (
                  <div key={s.label}>
                    <dt className="mono-sm text-steel">{s.label}</dt>
                    <dd className="text-[15px]">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
