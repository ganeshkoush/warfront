'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cls } from '@/lib/format';
import { scrollToTarget } from '@/lib/motion/lenis';

/** Sections of a country page, by the id of their heading, in page order. Missing ones are skipped. */
const SECTIONS: { id: string; label: string }[] = [
  { id: 'figures-h', label: 'Figures' },
  { id: 'trend-h', label: 'Spending trend' },
  { id: 'profile-h', label: 'Force profile' },
  { id: 'ops-h', label: 'Equipment' },
  { id: 'hist-h', label: 'History' },
  { id: 'conflict-h', label: 'Conflicts' },
  { id: 'violence-h', label: 'Violence data' },
  { id: 'nuclear-h', label: 'Nuclear' },
  { id: 'nb-h', label: 'Neighbours' },
];

const noSubscribe = () => () => {};
/** Ids of the sections present on this page, as one string so the snapshot is stable between renders. */
const presentIds = () => SECTIONS.filter((s) => document.getElementById(s.id)).map((s) => s.id).join(' ');

/**
 * Sticky "jump to" bar under the country header. It lists only the sections this country actually has,
 * highlights the one being read, and on small screens scrolls sideways (the active item stays in view).
 */
export function SectionNav() {
  const ids = useSyncExternalStore(noSubscribe, presentIds, () => '');
  const present = SECTIONS.filter((s) => ids.split(' ').includes(s.id));
  const [active, setActive] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const found = SECTIONS.filter((s) => ids.split(' ').includes(s.id));
    if (!found.length) return;
    // A section counts as "current" once its heading passes a line a little below the sticky bars.
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((en) => en.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-120px 0px -60% 0px' },
    );
    found.forEach((s) => io.observe(document.getElementById(s.id)!));
    return () => io.disconnect();
  }, [ids]);

  useEffect(() => {
    if (!active || !bar.current) return;
    const el = bar.current.querySelector<HTMLElement>(`[data-target="${active}"]`);
    // Scroll only the bar sideways (never the page) so the current section's link stays visible.
    if (el) bar.current.scrollTo({ left: el.offsetLeft - bar.current.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [active]);

  return (
    <nav aria-label="On this page" className="sticky top-[var(--nav-h)] z-30 border-y border-[var(--line)] bg-ink-0/92 backdrop-blur">
      <div ref={bar} className="wrap flex h-12 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
        <span className="mono-sm mr-3 shrink-0 text-steel">Jump to</span>
        {present.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            data-target={s.id}
            aria-current={active === s.id ? 'location' : undefined}
            onClick={(ev) => {
              // Land on the start of the section, just below the site nav and this bar.
              const heading = document.getElementById(s.id);
              const section = heading?.closest('section') ?? heading;
              if (!section) return;
              ev.preventDefault();
              // Lenis has its own handler for #anchor links (fixed 80px offset, aimed at the heading): skip it.
              ev.stopPropagation();
              const navH = document.querySelector('nav[aria-label="Primary"]')?.getBoundingClientRect().height ?? 64;
              const y = window.scrollY + section.getBoundingClientRect().top - navH - (bar.current?.offsetHeight ?? 48);
              scrollToTarget(Math.max(0, Math.round(y)), 0);
              history.replaceState(history.state, '', `#${s.id}`);
            }}
            className={cls(
              'mono-sm relative shrink-0 px-3 py-2 transition-colors',
              active === s.id ? 'text-paper after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:bg-signal' : 'text-sand hover:text-paper',
            )}
          >
            {s.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
