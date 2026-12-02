'use client';

import { useEffect, useRef } from 'react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import type { GameInfo } from './catalog';

/** Game sound on/off. Sound exists only inside the games; this is its one switch (also in ⊕ settings). */
export function SoundToggle({ className }: { className?: string }) {
  const { settings, setSetting } = useExperience();
  const on = settings.gameSound;
  return (
    <button
      type="button"
      onClick={() => setSetting('gameSound', !on)}
      aria-pressed={on}
      title={on ? 'Game sound on: click to mute' : 'Game sound off: click to turn on'}
      className={cls('mono-sm inline-flex h-9 items-center gap-2 border px-3 transition-colors', on ? 'border-signal/60 text-paper' : 'border-[var(--line)] text-steel hover:text-paper', className)}
    >
      <svg width="16" height="13" viewBox="0 0 18 14" aria-hidden="true">
        <path d="M1 5h3l4-3.5v11L4 9H1z" fill="none" stroke="currentColor" strokeWidth="1.3" />
        {on ? (
          <g fill="none" stroke="var(--signal)" strokeWidth="1.3">
            <path d="M11 4.5q1.6 2.5 0 5" />
            <path d="M13.5 2.5q3.4 4.5 0 9" />
          </g>
        ) : (
          <path d="M11.5 4.5l5 5M16.5 4.5l-5 5" stroke="currentColor" strokeWidth="1.3" />
        )}
      </svg>
      Sound {on ? 'on' : 'off'}
    </button>
  );
}

/** Goal, numbered steps, controls table, scoring and tip — the same content in the briefing and the in-game help. */
export function HowToContent({ g, compact }: { g: GameInfo; compact?: boolean }) {
  const h = g.how;
  return (
    <div className={cls('grid gap-8', !compact && 'lg:grid-cols-[1.25fr_1fr]')}>
      <div>
        <p className="mono-sm text-signal">Objective</p>
        <p className="mt-2 font-display text-[clamp(24px,2.2vw,32px)] leading-[1.15] text-paper">{h.goal}</p>
        <p className="mono-sm mt-7 text-steel">How to play</p>
        <ol className="mt-3 space-y-3">
          {h.steps.map((s, i) => (
            <li key={i} className="flex gap-4 text-[16px] leading-relaxed text-sand">
              <span className="mono-sm mt-[3px] grid h-6 w-6 shrink-0 place-items-center border border-signal/50 text-signal" aria-hidden="true">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="space-y-7">
        <div>
          <p className="mono-sm text-steel">Controls</p>
          <dl className="mt-3 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {h.controls.map((c) => (
              <div key={c.keys} className="flex items-start justify-between gap-4 py-2.5">
                <dt className="flex flex-wrap gap-1">
                  {c.keys.split(' · ').map((k) => (
                    <kbd key={k} className="mono-sm rounded-[3px] border border-[var(--line)] border-b-2 bg-ink-1 px-2 py-0.5 text-paper">
                      {k}
                    </kbd>
                  ))}
                </dt>
                <dd className="text-right text-[14px] text-sand">{c.does}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="mono-sm text-steel">Scoring</p>
          <p className="mt-2 text-[15px] leading-relaxed text-sand">{h.scoring}</p>
        </div>
        {h.tip && (
          <p className="border-l-2 border-signal pl-4 text-[15px] leading-relaxed text-paper">
            <span className="mono-sm block text-signal">Tip</span>
            {h.tip}
          </p>
        )}
      </div>
    </div>
  );
}

/** Mission briefing shown before a game starts: what it teaches, how to play, then "Start". */
export function Briefing({ g, daily, onStart, onBack }: { g: GameInfo; daily?: boolean; onStart: () => void; onBack: () => void }) {
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => start.current?.focus({ preventScroll: true }), []);
  return (
    <section aria-labelledby="brief-title" className="brief-in relative overflow-hidden border border-[var(--line)] bg-ink-0 text-paper">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(213,93,81,.10),transparent_55%)]" aria-hidden="true" />
      <header className="relative flex flex-wrap items-end justify-between gap-6 border-b border-[var(--line)] px-6 py-6 md:px-8">
        <div>
          <p className="mono-sm text-signal">
            {daily ? 'Daily challenge · ' : ''}Mission briefing · Simulation {g.n}
          </p>
          <h2 id="brief-title" className="display mt-2 text-[clamp(40px,5vw,76px)] leading-[0.95]">
            {g.title}
          </h2>
          <p className="mono-sm mt-3 flex flex-wrap gap-x-4 gap-y-1 text-steel">
            <span>{g.how.kind}</span>
            <span>About {g.how.minutes} min</span>
            <span>Teaches: {g.teaches}</span>
          </p>
        </div>
        <SoundToggle />
      </header>
      <div className="relative px-6 py-8 md:px-8">
        <HowToContent g={g} />
      </div>
      <footer className="relative flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] px-6 py-5 md:px-8">
        <button type="button" onClick={onBack} className="mono-sm link-u text-steel hover:text-paper">
          ← All simulations
        </button>
        <button ref={start} type="button" onClick={onStart} className="btn-start group" data-cursor-label="Go">
          Start mission
          <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
            →
          </span>
        </button>
      </footer>
    </section>
  );
}
