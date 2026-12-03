'use client';

import { useEffect, useRef, useState } from 'react';
import type { Era } from '@/lib/types';
import { Plate, Credit } from '@/components/ui/Plate';
import { Sources } from '@/components/ui/Sources';
import { Reveal } from '@/components/ui/Reveal';
import { cls } from '@/lib/format';
import { useExperience } from '@/lib/experience/Experience';
import { centreInBar, jumpBelowBars } from '@/lib/motion/lenis';

/** Documentary timeline with a sticky era index that tracks the reader's position. */
export function Timeline({ eras }: { eras: Era[] }) {
  const [active, setActive] = useState(eras[0].id);
  const { discover } = useExperience();
  const nav = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);

  // On narrow screens the era index scrolls sideways: keep the current era's link in view.
  useEffect(() => {
    const item = list.current?.querySelector<HTMLElement>(`[data-era="${active}"]`);
    if (list.current && item) centreInBar(list.current, item);
  }, [active]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          setActive(e.target.id);
          discover('era', e.target.id);
        }),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    eras.forEach((e) => {
      const el = document.getElementById(e.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [eras, discover]);

  return (
    <div className="relative">
      {/* Sticky era index */}
      <nav ref={nav} aria-label="Eras" className="sticky top-[var(--nav-h)] z-20 border-b border-[var(--line-dark)] bg-paper/95 backdrop-blur">
        <ol ref={list} className="wrap no-scrollbar flex gap-1 overflow-x-auto py-3">
          {eras.map((e) => (
            <li key={e.id}>
              <a
                href={`#${e.id}`}
                data-era={e.id}
                aria-current={active === e.id ? 'true' : undefined}
                onClick={(ev) => {
                  const section = document.getElementById(e.id);
                  if (!section) return;
                  ev.preventDefault();
                  ev.stopPropagation();
                  jumpBelowBars(section, nav.current);
                  history.replaceState(history.state, '', `#${e.id}`);
                }}
                className={cls(
                  'mono-sm flex items-center gap-2 whitespace-nowrap px-3 py-2 transition-colors',
                  active === e.id ? 'bg-ink-1 text-paper' : 'text-[#4a4e47] hover:text-ink-1',
                )}
              >
                <span className={active === e.id ? 'text-signal' : ''}>{e.index}</span> {e.name}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {eras.map((era, i) => (
        <section key={era.id} id={era.id} className="scroll-mt-32 border-b border-[var(--line-dark)] py-[clamp(56px,8vw,112px)]" aria-labelledby={`${era.id}-h`}>
          <div className="wrap grid gap-10 lg:grid-cols-12">
            <header className={cls('lg:col-span-5', i % 2 === 1 && 'lg:order-2 lg:col-start-8')}>
              <div className="lg:sticky lg:top-[calc(var(--nav-h)+90px)]">
                <p className="mono text-[#5b5f57]">Era {era.index} · {era.span}</p>
                <h2 id={`${era.id}-h`} className="display mt-3 text-[clamp(48px,5.4vw,96px)]">{era.name}</h2>
                <Plate id={era.image} alt={era.imageAlt} sizes="(min-width:1024px) 40vw, 100vw" className="mt-8 aspect-[4/3]" />
                <Credit id={era.image} className="mt-2 !text-[#61655c]" />
              </div>
            </header>

            <div className={cls('lg:col-span-6', i % 2 === 1 ? 'lg:order-1 lg:col-start-1' : 'lg:col-start-7')}>
              <p className="font-display text-[clamp(26px,2.3vw,38px)] leading-[1.15]">{era.summary}</p>

              <div className="mt-10">
                <p className="mono-sm mb-4 flex items-center gap-2 text-[#2f4a2b]">
                  <span className="inline-block h-2 w-2 bg-moss" aria-hidden="true" /> Documented events
                </p>
                <ol className="relative border-l border-[var(--line-dark)]">
                  {era.events.map((ev) => (
                    <Reveal as="li" key={ev.title} className="relative pb-8 pl-8 last:pb-0">
                      <span className="absolute -left-[5px] top-2 h-[9px] w-[9px] bg-ink-1" aria-hidden="true" />
                      <p className="mono-sm text-signal">{ev.date}</p>
                      <h3 className="mt-1 font-display text-[clamp(24px,2vw,32px)] leading-tight">{ev.title}</h3>
                      <p className="mt-2 max-w-[58ch] text-[16px] leading-relaxed text-[#2c302a]">{ev.text}</p>
                    </Reveal>
                  ))}
                </ol>
              </div>

              <aside className="mt-12 border-l-4 border-alert bg-[#e2dfd3] p-6" aria-label="Interpretation">
                <p className="mono-sm flex items-center gap-2 text-alert">Interpretation — editorial analysis, not established fact</p>
                <p className="mt-3 font-display text-[22px] italic leading-snug text-ink-1">{era.interpretation}</p>
              </aside>

              <Sources sources={era.sources} className="mt-10 text-ink-1" idPrefix={`ref-${era.id}`} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
