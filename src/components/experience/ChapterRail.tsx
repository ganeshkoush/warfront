'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

export interface RailChapter {
  id: string;
  n: string;
  label: string;
}

/**
 * Fixed chapter index for long pages: shows scroll progress, the current chapter, and plays a brief
 * "unlocked" cue the first time each chapter is reached. Hidden below the lg breakpoint.
 */
export function ChapterRail({ chapters }: { chapters: RailChapter[] }) {
  const { progress, discover } = useExperience();
  const [active, setActive] = useState<string | null>(null);
  const [flash, setFlash] = useState<RailChapter | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const seen = useRef(new Set<string>());

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = e.target.id;
          setActive(id);
          const ch = chapters.find((c) => c.id === id);
          if (ch && !seen.current.has(id)) {
            seen.current.add(id);
            if (!progress.chapters.includes(`home:${id}`)) {
              setFlash(ch);
              window.setTimeout(() => setFlash((f) => (f?.id === id ? null : f)), 2200);
            }
            discover('chapter', `home:${id}`);
          }
        }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    chapters.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    });
    const onScroll = () => {
      const h = document.documentElement;
      const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      if (bar.current) bar.current.style.transform = `scaleY(${p})`;
      // Stay out of the way of the opening hero.
      const show = h.scrollTop > window.innerHeight * 0.75;
      if (navRef.current) {
        navRef.current.style.opacity = show ? '1' : '0';
        navRef.current.style.visibility = show ? 'visible' : 'hidden';
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
    // progress.chapters is read once per chapter; re-running on every change would reset observers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapters, discover]);

  return (
    <>
      <nav ref={navRef} aria-label="Chapters on this page" className="pointer-events-none fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 opacity-0 transition-[opacity,visibility] duration-500 lg:block" style={{ visibility: 'hidden' }}>
        <div className="relative flex flex-col items-end gap-3.5 py-2 pr-3">
          <span className="absolute right-0 top-0 h-full w-px bg-[var(--line)]" aria-hidden="true">
            <span ref={bar} className="absolute inset-0 origin-top bg-signal" style={{ transform: 'scaleY(0)' }} />
          </span>
          {chapters.map((c) => {
            const on = active === c.id;
            const visited = progress.chapters.includes(`home:${c.id}`);
            return (
              <a key={c.id} href={`#${c.id}`} className="group pointer-events-auto relative grid h-4 w-4 place-items-center" aria-current={on ? 'true' : undefined} aria-label={`Chapter ${c.n}: ${c.label}`}>
                <span className={cls('mono-sm pointer-events-none absolute right-6 whitespace-nowrap bg-ink-0/70 px-1.5 py-0.5 transition-all duration-300', on ? 'text-paper opacity-100' : 'translate-x-1 text-sand opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100')}>
                  {c.n} {c.label}
                </span>
                <span className={cls('block h-1.5 w-1.5 rotate-45 border transition-colors', on ? 'border-signal bg-signal' : visited ? 'border-sand bg-sand/60' : 'border-steel')} />
              </a>
            );
          })}
        </div>
      </nav>
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash.id}
            className="pointer-events-none fixed right-12 top-[calc(50%+150px)] z-40 hidden border-r-2 border-signal bg-ink-0/80 px-3 py-2 text-right backdrop-blur lg:block"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.5 }}
            aria-hidden="true"
          >
            <p className="mono-sm text-steel">Chapter {flash.n}</p>
            <p className="mono text-paper">{flash.label} — unlocked</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
