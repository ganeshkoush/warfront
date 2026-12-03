'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import { getGsap } from '@/lib/gsap';
import { useIdleEffect } from '@/lib/motion/idle';

export interface RailChapter {
  id: string;
  n: string;
  label: string;
}

/**
 * Fixed chapter index for long pages: shows scroll progress, the current chapter, and plays a brief
 * "unlocked" cue the first time each chapter is reached. Labels show on hover or focus only, so they never sit over
 * a full-width paragraph. Driven by ScrollTrigger, so it stays correct
 * across pinned sections and Lenis smooth scroll. Hidden below the lg breakpoint.
 */
export function ChapterRail({ chapters }: { chapters: RailChapter[] }) {
  const { progress, discover } = useExperience();
  const [active, setActive] = useState<string | null>(null);
  const [flash, setFlash] = useState<RailChapter | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const seen = useRef(new Set<string>());

  useIdleEffect(() => {
    const { ScrollTrigger } = getGsap();
    const activate = (ch: RailChapter) => {
      setActive(ch.id);
      if (seen.current.has(ch.id)) return;
      seen.current.add(ch.id);
      if (!progress.chapters.includes(`home:${ch.id}`)) {
        setFlash(ch);
        window.setTimeout(() => setFlash((f) => (f?.id === ch.id ? null : f)), 2200);
      }
      discover('chapter', `home:${ch.id}`);
    };

    // One ScrollTrigger per chapter: it is "active" while the chapter crosses the middle of the
    // viewport. refreshPriority -1 makes these recalculate after the page's pinned sections,
    // whose extra scroll distance shifts everything below them.
    const triggers = chapters.flatMap((ch) => {
      const el = document.getElementById(ch.id);
      if (!el) return [];
      return [
        ScrollTrigger.create({
          trigger: el,
          start: 'top 50%',
          end: 'bottom 50%',
          refreshPriority: -1,
          onToggle: (self) => self.isActive && activate(ch),
        }),
      ];
    });

    // Overall progress + hide the rail over the opening hero.
    const page = ScrollTrigger.create({
      start: 0,
      end: 'max',
      refreshPriority: -1,
      onUpdate: (self) => {
        if (bar.current) bar.current.style.transform = `scaleY(${self.progress})`;
        const show = self.scroll() > window.innerHeight * 0.75;
        if (navRef.current) {
          navRef.current.style.opacity = show ? '1' : '0';
          navRef.current.style.visibility = show ? 'visible' : 'hidden';
        }
      },
    });
    // No explicit refresh here: ScrollTrigger measures new triggers itself and refreshes on load.

    return () => {
      triggers.forEach((t) => t.kill());
      page.kill();
    };
    // progress.chapters is read once per chapter; re-running on every change would reset the triggers.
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
                <span className={cls('mono-sm pointer-events-none absolute right-6 whitespace-nowrap bg-ink-0/70 px-1.5 py-0.5 transition-all duration-300 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100', on ? 'text-paper' : 'translate-x-1 text-sand')}>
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
            className="pointer-events-none fixed right-12 top-[calc(50%+150px)] z-40 hidden border-r-2 border-signal bg-ink-0/80 px-3 py-2 text-right backdrop-blur xl:block"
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
