'use client';

/**
 * Identify the Silhouette 2.0. A real aircraft's silhouette (cut from its Commons photograph)
 * banks and turns in 3D against a sky that changes with the time of day. Three difficulty levels
 * change the number of options, the time allowed and how much the aircraft moves. Streaks score
 * a bonus; the round's best is saved.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { mulberry32, shuffle, pickOne } from './rng';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { cls } from '@/lib/format';

export interface SilTech {
  slug: string;
  name: string;
  category: string;
  country: string;
  silhouette: string;
  milestone: string;
}

const LEVELS = {
  easy: { label: 'Easy', options: 4, seconds: 20, motion: 0.35 },
  standard: { label: 'Standard', options: 6, seconds: 12, motion: 0.7 },
  hard: { label: 'Hard', options: 6, seconds: 7, motion: 1 },
} as const;
type Level = keyof typeof LEVELS;

/**
 * Sky by time of day. The silhouette images are dark aircraft on a light paper background, so:
 * by day they are multiplied onto the sky (paper → transparent, aircraft stays dark);
 * at night they are inverted and screened (aircraft → moonlit grey, background → transparent).
 */
const SKIES = [
  { name: 'Dawn', bg: 'linear-gradient(180deg,#2b3550 0%,#c9826b 62%,#f0c48a 100%)', blend: 'multiply', ink: 'brightness(1.2) contrast(1.5)' },
  { name: 'Midday', bg: 'linear-gradient(180deg,#5e8fc0 0%,#a9c7e2 70%,#dfe9ef 100%)', blend: 'multiply', ink: 'brightness(1.2) contrast(1.5)' },
  { name: 'Dusk', bg: 'linear-gradient(180deg,#1b1f35 0%,#7a3f4a 58%,#d2794d 100%)', blend: 'multiply', ink: 'brightness(1.2) contrast(1.5)' },
  { name: 'Night', bg: 'radial-gradient(120% 90% at 50% 100%,#25324a 0%,#0b0f1a 70%)', blend: 'screen', ink: 'invert(1) brightness(1.2) contrast(1.6) brightness(0.6)' },
] as const;

const ROUNDS = 8;

export default function SilhouetteSky({ seed, daily, onExit, onAgain, pool }: GameProps & { pool: SilTech[] }) {
  const { play } = useExperience();
  const [level, setLevel] = useState<Level | null>(daily ? 'standard' : null);
  const L = level ? LEVELS[level] : LEVELS.standard;
  const rounds = useMemo(() => {
    const r = mulberry32(seed);
    return shuffle(r, pool)
      .slice(0, ROUNDS)
      .map((t) => {
        // Distractors: same category first, so the choice is a real test.
        const same = shuffle(r, pool.filter((x) => x.slug !== t.slug && x.category === t.category));
        const rest = shuffle(r, pool.filter((x) => x.slug !== t.slug && x.category !== t.category));
        const options = shuffle(r, [t, ...[...same, ...rest].slice(0, L.options - 1)]);
        return { t, options, sky: pickOne(r, SKIES), mirror: level === 'hard' && r() > 0.5 };
      });
  }, [seed, pool, L.options, level]);

  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [log, setLog] = useState<{ ok: boolean; points: number; slug: string; chose: string }[]>([]);
  const [left, setLeft] = useState<number>(L.seconds);
  const deadline = useRef(0);
  const streak = (() => {
    let s = 0;
    for (let k = log.length - 1; k >= 0 && log[k].ok; k--) s++;
    return s;
  })();
  const round = rounds[i];

  // Countdown (time runs out = counts as a miss).
  useEffect(() => {
    if (!level || picked || i >= ROUNDS) return;
    deadline.current = performance.now() + L.seconds * 1000;
    const id = window.setInterval(() => {
      const s = Math.max(0, (deadline.current - performance.now()) / 1000);
      setLeft(s);
      if (s <= 0) {
        window.clearInterval(id);
        setPicked('__timeout');
        setLog((l) => [...l, { ok: false, points: 0, slug: rounds[i].t.slug, chose: 'No answer' }]);
        play('wrong');
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [level, picked, i, L.seconds, rounds, play]);

  const choose = (slug: string) => {
    if (picked) return;
    const ok = slug === round.t.slug;
    // Points: 100 + up to 50 for speed, ×(1 + 0.25 per streak step).
    const pts = ok ? Math.round((100 + 50 * (left / L.seconds)) * (1 + 0.25 * streak)) : 0;
    setPicked(slug);
    setLog((l) => [...l, { ok, points: pts, slug: round.t.slug, chose: pool.find((x) => x.slug === slug)?.name ?? slug }]);
    play(ok ? 'correct' : 'wrong');
  };
  const next = () => {
    setPicked(null);
    setLeft(L.seconds);
    setI((n) => n + 1);
  };

  if (!level) {
    return (
      <GameShell n="02" title="Identify the Silhouette 2.0" onExit={onExit}>
        <p className="max-w-xl text-[15px] text-sand">Eight aircraft, each a silhouette against a different sky. Pick a level:</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {(Object.keys(LEVELS) as Level[]).map((k) => (
            <button key={k} type="button" onClick={() => setLevel(k)} className="border border-[var(--line)] p-4 text-left hover:border-signal">
              <span className="font-display text-[26px]">{LEVELS[k].label}</span>
              <span className="mono-sm mt-2 block text-steel">
                {LEVELS[k].options} options · {LEVELS[k].seconds} s{k === 'hard' ? ' · may be mirrored' : ''}
              </span>
            </button>
          ))}
        </div>
      </GameShell>
    );
  }

  if (i >= ROUNDS) {
    const reviews: Review[] = log.map((l) => {
      const t = pool.find((x) => x.slug === l.slug)!;
      return { label: l.ok ? t.name : `${t.name} (you chose ${l.chose})`, ok: l.ok, explain: `${t.category}, ${t.country}. ${t.milestone}.`, link: { href: `/technology/air/${t.slug}`, label: `Open ${t.name}` } };
    });
    const score = log.filter((l) => l.ok).length;
    const points = log.reduce((s, l) => s + l.points, 0);
    return (
      <GameShell n="02" title="Identify the Silhouette 2.0" onExit={onExit}>
        <Result id="silhouette2" daily={daily} score={score} of={ROUNDS} reviews={reviews} onAgain={onAgain} onExit={onExit} note={`${L.label} · ${points.toLocaleString('en-GB')} points · best streak ${Math.max(0, ...log.map((_, k) => { let s = 0; for (let j = k; j >= 0 && log[j].ok; j--) s++; return s; }))}`} />
      </GameShell>
    );
  }

  const m = motionLevel() === 'full' ? L.motion : 0;
  return (
    <GameShell n="02" title="Identify the Silhouette 2.0" status={`${i + 1} / ${ROUNDS} · streak ${streak} · ${round.sky.name}`} onExit={onExit}>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="relative aspect-[16/10] overflow-hidden" data-surface={round.sky.name === 'Midday' || round.sky.name === 'Dawn' ? 'light' : 'dark'} style={{ background: round.sky.bg, perspective: '900px' }}>
            {/* Mirroring sits on the wrapper; the 3D bank-and-turn animation runs on the image. */}
            <div className="absolute inset-[12%]" style={{ transform: round.mirror ? 'scaleX(-1)' : undefined, mixBlendMode: round.sky.blend }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={round.t.slug} src={round.t.silhouette} alt="Aircraft silhouette to identify" className="sil-fly h-full w-full object-contain" style={{ filter: round.sky.ink, ['--m' as string]: String(m) }} />
            </div>
            {round.sky.name === 'Night' && <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(1px_1px_at_20%_30%,#fff,transparent),radial-gradient(1px_1px_at_70%_20%,#fff,transparent),radial-gradient(1px_1px_at_40%_70%,#fff,transparent)] opacity-60" />}
          </div>
          {/* Time bar */}
          <div className="mt-2 h-1 bg-[var(--line)]" role="progressbar" aria-label="Time left" aria-valuemin={0} aria-valuemax={L.seconds} aria-valuenow={Math.ceil(left)}>
            <div className="h-full bg-signal" style={{ width: `${(left / L.seconds) * 100}%` }} />
          </div>
        </div>
        <div className="lg:col-span-5">
          <p className="mono-sm text-steel">Which aircraft is this?</p>
          <div className="mt-3 grid gap-2">
            {round.options.map((o) => {
              const right = picked && o.slug === round.t.slug;
              const wrong = picked === o.slug && o.slug !== round.t.slug;
              return (
                <button key={o.slug} type="button" disabled={!!picked} onClick={() => choose(o.slug)} className={cls('border px-4 py-2.5 text-left text-[15px] transition-colors', right ? 'border-[#8fbf7a] bg-[#8fbf7a]/15' : wrong ? 'border-signal bg-signal/15' : 'border-[var(--line)] hover:border-paper/60')}>
                  {o.name}
                </button>
              );
            })}
          </div>
          {picked && (
            <div className="mt-4" aria-live="polite">
              <p className="text-[15px] text-paper">
                {picked === round.t.slug ? 'Correct — ' : picked === '__timeout' ? 'Time — ' : 'Not quite — '}
                {round.t.name} · {round.t.country}
              </p>
              <p className="mt-1 text-[14px] text-sand">{round.t.milestone}.</p>
              <button type="button" onClick={next} className="btn mt-4 text-paper" autoFocus>
                {i + 1 < ROUNDS ? 'Next aircraft →' : 'See results →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </GameShell>
  );
}
