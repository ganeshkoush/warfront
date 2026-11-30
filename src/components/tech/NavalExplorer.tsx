'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TechEntry } from '@/lib/types';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { cls } from '@/lib/format';

const ALL = 'All';

/** "Ship register": a typographic list on the left, a live preview plate on the right. */
export function NavalExplorer({ items }: { items: TechEntry[] }) {
  const [type, setType] = useState(ALL);
  const types = useMemo(() => [ALL, ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const shown = useMemo(
    () => items.filter((i) => type === ALL || i.category === type).sort((a, b) => a.year - b.year),
    [items, type],
  );
  const [activeSlug, setActive] = useState(shown[0]?.slug);
  const active = shown.find((s) => s.slug === activeSlug) ?? shown[0];

  return (
    <div className="wrap">
      <div role="group" aria-label="Filter by vessel type" className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto border-y border-[var(--line)] px-[var(--gutter)] py-4">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            aria-pressed={type === t}
            onClick={() => {
              setType(t);
              const first = items.filter((i) => t === ALL || i.category === t).sort((a, b) => a.year - b.year)[0];
              setActive(first?.slug);
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-10 py-10 lg:grid-cols-12">
        <ol className="lg:col-span-6" aria-label="Vessels">
          {shown.map((s) => {
            const on = s.slug === active?.slug;
            return (
              <li key={s.slug} className="border-b border-[var(--line)]">
                <div
                  className={cls('group grid cursor-pointer grid-cols-[3.5rem_1fr_auto] items-center gap-4 py-4 transition-colors', on ? 'text-paper' : 'text-sand hover:text-paper')}
                  onMouseEnter={() => setActive(s.slug)}
                >
                  <span className={cls('mono-sm tabular-nums transition-colors', on ? 'text-signal' : 'text-steel')}>{s.year}</span>
                  <button
                    type="button"
                    className="text-left"
                    onFocus={() => setActive(s.slug)}
                    onClick={() => setActive(s.slug)}
                    aria-current={on ? 'true' : undefined}
                  >
                    <span className="block font-display text-[clamp(24px,2.2vw,36px)] leading-tight">{s.name}</span>
                    <span className="mono-sm text-steel">{s.category} · {s.country}</span>
                  </button>
                  <Link href={`/technology/naval/${s.slug}`} className="mono-sm text-steel hover:text-paper lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100 lg:focus:opacity-100" aria-label={`Open ${s.name}`}>
                    Open →
                  </Link>
                </div>
                {/* Mobile: inline preview of the active vessel */}
                {on && (
                  <div className="pb-6 lg:hidden">
                    <Plate id={s.image} alt={s.name} sizes="100vw" className="aspect-[16/10]" />
                    <p className="mt-3 text-[15px] text-sand">{s.summary}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <div className="hidden lg:col-span-6 lg:block">
          <div className="sticky top-[calc(var(--nav-h)+24px)]">
            <AnimatePresence mode="wait">
              {active && (
                <motion.div
                  key={active.slug}
                  initial={{ opacity: 0, clipPath: 'inset(0 0 0 100%)' }}
                  animate={{ opacity: 1, clipPath: 'inset(0 0 0 0%)' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: [0.2, 0.7, 0.1, 1] }}
                >
                  <Plate id={active.image} alt={active.name} sizes="50vw" className="aspect-[16/10]" />
                  <div className="mt-5 flex items-start justify-between gap-6">
                    <div>
                      <p className="mono-sm text-signal">{active.milestone}</p>
                      <h3 className="mt-2 font-display text-[40px] leading-none">{active.name}</h3>
                    </div>
                    <BookmarkButton id={`tech:${active.slug}`} label={active.name} />
                  </div>
                  <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-sand">{active.significance}</p>
                  <dl className="mt-6 grid grid-cols-2 border-t border-[var(--line)]">
                    {active.specs.slice(0, 4).map((sp) => (
                      <div key={sp.label} className="border-b border-[var(--line)] py-3 pr-4">
                        <dt className="mono-sm text-steel">{sp.label}</dt>
                        <dd className="mt-1 text-[15px]">
                          {sp.value} {sp.estimate && <span className="tag-est">Est.</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <Link href={`/technology/naval/${active.slug}`} className="btn mt-6">Full entry →</Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
