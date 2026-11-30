'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TechEntry } from '@/lib/types';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { cls } from '@/lib/format';

/** An index of concepts: numbered rows that open into a short dossier. */
export function SystemsIndex({ items }: { items: TechEntry[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.slug ?? null);
  return (
    <ol className="border-t border-[var(--line)]">
      {items.map((s, i) => {
        const on = open === s.slug;
        const id = `sys-${s.slug}`;
        return (
          <li key={s.slug} className="border-b border-[var(--line)]">
            <h3>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={id}
                onClick={() => setOpen(on ? null : s.slug)}
                className={cls('grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 py-5 text-left transition-colors', on ? 'text-paper' : 'text-sand hover:text-paper')}
              >
                <span className={cls('mono-sm', on ? 'text-signal' : 'text-steel')}>{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="block font-display text-[clamp(26px,2.4vw,40px)] leading-none">{s.name}</span>
                  <span className="mono-sm mt-2 block text-steel">{s.category} · {s.milestone}</span>
                </span>
                <span aria-hidden="true" className={cls('mono text-xl transition-transform duration-500', on && 'rotate-45 text-signal')}>+</span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  id={id}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-6 pb-8 pl-0 md:grid-cols-[2.5rem_1fr_16rem] md:gap-4">
                    <span className="hidden md:block" />
                    <div>
                      <p className="text-[16px] leading-relaxed text-paper/90">{s.summary}</p>
                      <p className="mt-3 text-[15px] leading-relaxed text-sand">{s.significance}</p>
                      {s.facts?.[0] && (
                        <p className="mt-4 border-l-2 border-signal pl-4 text-[14px] italic text-sand">{s.facts[0]}</p>
                      )}
                      <div className="mt-5 flex items-center gap-6">
                        <Link href={`/technology/systems/${s.slug}`} className="mono-sm link-u text-paper">Read entry →</Link>
                        <BookmarkButton id={`tech:${s.slug}`} label={s.name} />
                      </div>
                    </div>
                    <Plate id={s.image} alt={s.name} sizes="16rem" className="aspect-[4/3] w-full" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ol>
  );
}
