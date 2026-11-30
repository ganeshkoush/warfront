'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

/** One answered round, shown on the result card with its explanation and a link to read more. */
export interface Review {
  label: string;
  ok: boolean;
  explain: string;
  link?: { href: string; label: string };
}

/** Frame shared by every simulation: title bar, score, exit; focus moves to the title on open. */
export function GameShell({ n, title, status, onExit, children, className }: { n: string; title: string; status?: React.ReactNode; onExit: () => void; children: React.ReactNode; className?: string }) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => h.current?.focus({ preventScroll: false }), []);
  return (
    <section aria-labelledby="game-title" className={cls('border border-[var(--line)] bg-ink-0 text-paper', className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-3">
        <div className="flex items-baseline gap-3">
          <span className="mono-sm text-signal">Simulation {n}</span>
          <h2 id="game-title" ref={h} tabIndex={-1} className="font-display text-[26px] leading-none outline-none">
            {title}
          </h2>
        </div>
        <div className="flex items-center gap-4">
          {status && <div className="mono-sm text-sand">{status}</div>}
          <button type="button" onClick={onExit} className="mono-sm link-u text-steel hover:text-paper">
            ← All simulations
          </button>
        </div>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

/** End-of-game card: saves the best score (0–1) and lists every answer with a link. */
export function Result({ id, score, of, reviews, onAgain, onExit, note, daily }: { id: string; score: number; of: number; reviews: Review[]; onAgain: () => void; onExit: () => void; note?: string; /** daily-challenge key, e.g. "daily:2026-11-30" */ daily?: string }) {
  const { recordGame, play } = useExperience();
  const saved = useRef(false);
  useEffect(() => {
    if (saved.current) return;
    saved.current = true;
    recordGame(id, of ? score / of : 0);
    if (daily) recordGame(daily, of ? score / of : 0);
    play('achievement');
  }, [id, score, of, recordGame, play, daily]);
  return (
    <div aria-live="polite">
      <p className="mono-sm text-steel">Result</p>
      <p className="mt-1 font-display text-[clamp(44px,5vw,72px)] leading-none">
        {score}
        <span className="text-steel"> / {of}</span>
      </p>
      {note && <p className="mt-2 max-w-xl text-[15px] text-sand">{note}</p>}
      <ol className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {reviews.map((r, i) => (
          <li key={i} className="grid gap-1 py-3 sm:grid-cols-[2rem_1fr]">
            <span className={cls('mono-sm', r.ok ? 'text-[#8fbf7a]' : 'text-signal')} aria-label={r.ok ? 'Correct' : 'Incorrect'}>
              {r.ok ? '✓' : '✕'}
            </span>
            <span>
              <span className="block text-[15px] text-paper">{r.label}</span>
              <span className="block text-[14px] leading-relaxed text-sand">{r.explain}</span>
              {r.link &&
                (r.link.href.startsWith('http') ? (
                  <a href={r.link.href} target="_blank" rel="noopener noreferrer" className="mono-sm link-u mt-1 inline-block text-steel hover:text-paper">
                    {r.link.label} ↗
                  </a>
                ) : (
                  <Link href={r.link.href} className="mono-sm link-u mt-1 inline-block text-steel hover:text-paper">
                    {r.link.label} →
                  </Link>
                ))}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onAgain} className="btn text-paper">
          Play again
        </button>
        <button type="button" onClick={onExit} className="mono-sm link-u self-center text-sand hover:text-paper">
          All simulations
        </button>
      </div>
    </div>
  );
}
