'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import { gameByN } from './catalog';
import { HowToContent, SoundToggle } from './HowToPlay';

/** One answered round, shown on the result card with its explanation and a link to read more. */
export interface Review {
  label: string;
  ok: boolean;
  explain: string;
  link?: { href: string; label: string };
}

/** Frame shared by every simulation: title bar, status, sound switch, "How to play", exit; focus moves to the title on open. */
export function GameShell({ n, title, status, onExit, children, className }: { n: string; title: string; status?: React.ReactNode; onExit: () => void; children: React.ReactNode; className?: string }) {
  const h = useRef<HTMLHeadingElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const info = gameByN(n);
  useEffect(() => h.current?.focus({ preventScroll: false }), []);
  return (
    <section aria-labelledby="game-title" className={cls('game-in border border-[var(--line)] bg-ink-0 text-paper', className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-ink-1/60 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <span className="mono-sm text-signal">Simulation {n}</span>
          <h2 id="game-title" ref={h} tabIndex={-1} className="font-display text-[26px] leading-none outline-none">
            {title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {status && <div className="mono-sm border border-[var(--line)] px-3 py-1.5 text-sand">{status}</div>}
          {info && (
            <button type="button" onClick={() => help.current?.showModal()} className="mono-sm inline-flex h-9 items-center gap-2 border border-[var(--line)] px-3 text-sand hover:border-paper hover:text-paper" aria-haspopup="dialog">
              <span aria-hidden="true" className="grid h-4 w-4 place-items-center rounded-full border border-current text-[10px]">?</span>
              How to play
            </button>
          )}
          <SoundToggle />
          <button type="button" onClick={onExit} className="mono-sm link-u text-steel hover:text-paper">
            ← All simulations
          </button>
        </div>
      </header>
      <div className="p-5">{children}</div>
      {info && (
        <dialog
          ref={help}
          aria-labelledby="help-title"
          className="m-auto max-h-[88vh] w-[min(920px,94vw)] overflow-y-auto border border-[var(--line)] bg-ink-0 p-0 text-paper backdrop:bg-black/70 backdrop:backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && help.current?.close()}
          // keys pressed while reading the help must not steer the game underneath
          onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-6 py-4">
            <p id="help-title" className="font-display text-[28px] leading-none">
              How to play · <span className="text-sand">{title}</span>
            </p>
            <button type="button" onClick={() => help.current?.close()} className="mono-sm border border-[var(--line)] px-3 py-1.5 hover:border-paper" autoFocus>
              Back to game ✕
            </button>
          </div>
          <div className="px-6 py-6">
            {info.how.controls.some((c) => c.keys.split(' / ')[0] === 'P') && <p className="mono-sm mb-6 text-steel">Real-time game: press P to pause before reading, then P again to carry on.</p>}
            <HowToContent g={info} />
          </div>
        </dialog>
      )}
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
