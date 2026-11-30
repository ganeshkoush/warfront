'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

export interface GTech {
  slug: string;
  name: string;
  domain: string;
  category: string;
  country: string;
  manufacturer?: string;
  year: number;
  milestone: string;
  img: string;
  /** two-tone silhouette, when a clear one could be generated */
  silhouette?: string;
  summary: string;
}
export interface GEvent {
  date: string;
  sort: number;
  title: string;
  era: string;
  text: string;
}
export interface GCountry {
  slug: string;
  name: string;
  region: string;
  capital: string;
  iso2: string;
}

type GameId = 'silhouette' | 'origin' | 'era' | 'chronology' | 'region';

const GAMES: { id: GameId; n: string; title: string; brief: string; rounds: number }[] = [
  { id: 'silhouette', n: '01', title: 'Identify the silhouette', brief: 'An aircraft is shown only as a silhouette against the sky. Name it.', rounds: 8 },
  { id: 'origin', n: '02', title: 'Country of origin', brief: 'Match a vehicle, ship or aircraft to the country that designed it.', rounds: 8 },
  { id: 'era', n: '03', title: 'Place it in time', brief: 'Match a technology to the period in which it first flew, sailed or entered service.', rounds: 8 },
  { id: 'chronology', n: '04', title: 'Order the timeline', brief: 'Put four historical events in chronological order.', rounds: 5 },
  { id: 'region', n: '05', title: 'Where in the world?', brief: 'Name the region of the world each country belongs to.', rounds: 8 },
];

const PERIODS = [
  { label: 'Before 1945', test: (y: number) => y < 1945 },
  { label: '1945–1969', test: (y: number) => y >= 1945 && y < 1970 },
  { label: '1970–1989', test: (y: number) => y >= 1970 && y < 1990 },
  { label: '1990–2009', test: (y: number) => y >= 1990 && y < 2010 },
  { label: '2010 onwards', test: (y: number) => y >= 2010 },
];
const REGIONS = ['Asia', 'Europe', 'Middle East', 'Africa', 'North America', 'South America', 'Oceania'];

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const pick = <T,>(a: T[], n: number) => shuffle(a).slice(0, n);

interface Q {
  prompt: string;
  img?: string;
  silhouette?: boolean;
  sil?: string;
  options: string[];
  answer: string | string[]; // string[] = ordering
  hint: string;
  explain: string;
  link?: { href: string; label: string };
  items?: { label: string; meta: string }[];
}

function build(id: GameId, tech: GTech[], events: GEvent[], countries: GCountry[]): Q[] {
  if (id === 'silhouette') {
    const pool = tech.filter((t) => t.domain === 'air');
    return pick(pool.filter((t) => t.silhouette), 8).map((t) => ({
      prompt: 'Which aircraft is this?',
      img: t.img,
      sil: t.silhouette,
      silhouette: true,
      options: shuffle([t.name, ...pick(pool.filter((x) => x.slug !== t.slug && x.category === t.category).concat(pick(pool.filter((x) => x.slug !== t.slug), 6)).filter((x, i, a) => a.findIndex((y) => y.slug === x.slug) === i), 3).map((x) => x.name)]),
      answer: t.name,
      hint: `${t.category} · ${t.country}`,
      explain: `${t.name} — ${t.summary} ${t.milestone}.`,
      link: { href: `/technology/${t.domain}/${t.slug}`, label: `Open ${t.name}` },
    }));
  }
  if (id === 'origin') {
    const pool = tech.filter((t) => !/Multiple|Multinational/.test(t.country));
    const countriesAll = [...new Set(pool.map((t) => t.country))];
    return pick(pool, 8).map((t) => ({
      prompt: `Where was the ${t.name} designed?`,
      img: t.img,
      options: shuffle([t.country, ...pick(countriesAll.filter((c) => c !== t.country), 3)]),
      answer: t.country,
      hint: t.manufacturer ? `Manufacturer: ${t.manufacturer}` : `${t.category}, ${t.milestone.toLowerCase()}`,
      explain: `${t.name}: ${t.country}${t.manufacturer ? ` — ${t.manufacturer}` : ''}. ${t.milestone}.`,
      link: { href: `/technology/${t.domain}/${t.slug}`, label: `Open ${t.name}` },
    }));
  }
  if (id === 'era') {
    return pick(tech, 8).map((t) => {
      const correct = PERIODS.find((p) => p.test(t.year))!.label;
      return {
        prompt: `When did the ${t.name} reach its milestone?`,
        img: t.img,
        options: PERIODS.map((p) => p.label),
        answer: correct,
        hint: `${t.category} · ${t.country}`,
        explain: `${t.milestone} — ${correct}. ${t.summary}`,
        link: { href: `/technology/${t.domain}/${t.slug}`, label: `Open ${t.name}` },
      };
    });
  }
  if (id === 'chronology') {
    return Array.from({ length: 5 }, () => {
      const eras = pick([...new Set(events.map((e) => e.era))], 4);
      const four = eras.map((era) => pick(events.filter((e) => e.era === era), 1)[0]);
      const order = [...four].sort((a, b) => a.sort - b.sort).map((e) => e.title);
      return {
        prompt: 'Tap the events from earliest to latest.',
        options: shuffle(four.map((e) => e.title)),
        answer: order,
        hint: `The earliest is from the ${[...four].sort((a, b) => a.sort - b.sort)[0].era} era.`,
        explain: [...four].sort((a, b) => a.sort - b.sort).map((e) => `${e.date} — ${e.title}`).join(' · '),
        items: four.map((e) => ({ label: e.title, meta: e.era })),
        link: { href: '/history', label: 'Open the history timeline' },
      };
    });
  }
  // region
  return pick(countries, 8).map((c) => ({
    prompt: `Which region is ${c.name} in?`,
    img: `/flags/${c.iso2}.svg`,
    options: shuffle([c.region, ...pick(REGIONS.filter((r) => r !== c.region), 3)]),
    answer: c.region,
    hint: `Its capital is ${c.capital || 'not listed'}.`,
    explain: `${c.name} is in ${c.region}${c.capital ? `; its capital is ${c.capital}` : ''}.`,
    link: { href: `/countries/${c.slug}`, label: `Open ${c.name}` },
  }));
}

function Game({ id, qs, onExit }: { id: GameId; qs: Q[]; onExit: () => void }) {
  const { play, recordGame, progress } = useExperience();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  const q = qs[i];
  const isOrder = Array.isArray(q.answer);
  const answered = isOrder ? order.length === q.options.length : chosen !== null;
  const correct = isOrder ? (q.answer as string[]).every((a, k) => order[k] === a) : chosen === q.answer;
  const meta = GAMES.find((g) => g.id === id)!;
  const best = progress.games[id];

  const resolve = (ok: boolean) => {
    play(ok ? 'correct' : 'wrong');
    if (ok) setScore((s) => s + (hint ? 0.5 : 1));
  };
  const choose = (o: string) => {
    if (answered) return;
    setChosen(o);
    resolve(o === q.answer);
  };
  const tapOrder = (o: string) => {
    if (answered || order.includes(o)) return;
    const next = [...order, o];
    setOrder(next);
    play('tick');
    if (next.length === q.options.length) resolve((q.answer as string[]).every((a, k) => next[k] === a));
  };
  const nextQ = () => {
    if (i + 1 >= qs.length) {
      setDone(true);
      recordGame(id, score / qs.length);
      return;
    }
    setI(i + 1);
    setChosen(null);
    setOrder([]);
    setHint(false);
  };

  if (done) {
    const pct = Math.round((score / qs.length) * 100);
    return (
      <div className="py-10 text-center">
        <p className="mono text-[var(--alert)]">{meta.title} · complete</p>
        <p className="display mt-4 text-[clamp(80px,14vw,220px)] leading-none">{pct}%</p>
        <p className="mono-sm mt-3 text-[#5b5f57]">
          {score} of {qs.length} points{best !== undefined ? ` · previous best ${Math.round(best * 100)}%` : ''} · hints count half
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <button type="button" className="btn text-ink-1" onClick={onExit}>All challenges</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <button type="button" onClick={onExit} className="mono-sm link-u text-[#5b5f57] hover:text-ink-1">← All challenges</button>
        <p className="mono-sm text-[#5b5f57]">
          Question {i + 1}/{qs.length} · Score {score}
        </p>
      </div>
      <div className="mt-3 h-[3px] bg-[var(--line-dark)]">
        <div className="h-full bg-[var(--alert)] transition-[width] duration-500" style={{ width: `${((i + (answered ? 1 : 0)) / qs.length) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.4 }} className="mt-8 grid gap-8 lg:grid-cols-12">
          {q.img && (
            <div className="lg:col-span-6">
              <div className={cls('relative overflow-hidden', q.img.startsWith('/flags') ? 'aspect-[4/3] max-w-sm border border-[var(--line-dark)]' : 'aspect-[16/10] bg-[#dcdad0]')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={q.img} alt="" className={cls('h-full w-full object-cover transition-opacity duration-700', q.sil && !answered && 'opacity-0')} />
                {q.sil && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={q.sil} alt={answered ? '' : 'Silhouette of an aircraft'} className={cls('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', answered && 'opacity-0')} />
                )}
                {q.silhouette && !answered && <span className="mono-sm absolute bottom-2 left-2 bg-ink-1 px-2 py-1 text-paper">Silhouette</span>}
              </div>
            </div>
          )}
          <div className={q.img ? 'lg:col-span-6' : 'lg:col-span-8'}>
            <h2 className="font-display text-[clamp(30px,3vw,48px)] leading-tight">{q.prompt}</h2>
            <div className={cls('mt-6 grid gap-2', isOrder ? '' : 'sm:grid-cols-2')}>
              {q.options.map((o) => {
                const pos = order.indexOf(o);
                const isAns = isOrder ? false : o === q.answer;
                const state = !answered ? '' : isOrder ? '' : isAns ? 'right' : o === chosen ? 'wrong' : 'dim';
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() => (isOrder ? tapOrder(o) : choose(o))}
                    disabled={answered || (isOrder && pos >= 0)}
                    className={cls(
                      'flex min-h-[52px] items-center gap-3 border px-4 py-3 text-left text-[15px] transition-colors',
                      state === 'right' && 'border-[#56674a] bg-[#56674a] text-paper',
                      state === 'wrong' && 'border-[var(--alert)] bg-[var(--alert)] text-paper',
                      state === 'dim' && 'border-[var(--line-dark)] opacity-50',
                      !state && 'border-[var(--line-dark)] hover:border-ink-1 hover:bg-ink-1 hover:text-paper disabled:hover:bg-transparent disabled:hover:text-ink-1',
                    )}
                  >
                    {isOrder && <span className="mono-sm grid h-6 w-6 shrink-0 place-items-center border border-current">{pos >= 0 ? pos + 1 : ''}</span>}
                    {o}
                  </button>
                );
              })}
            </div>
            {isOrder && !answered && order.length > 0 && (
              <button type="button" className="mono-sm link-u mt-3 text-[#5b5f57]" onClick={() => setOrder([])}>Reset order</button>
            )}
            {!answered && (
              <button type="button" onClick={() => setHint(true)} disabled={hint} className="mono-sm mt-5 border border-[var(--line-dark)] px-3 py-2 text-[#3e423b] disabled:opacity-100">
                {hint ? `Hint: ${q.hint}` : 'Show a hint (half points)'}
              </button>
            )}
            {answered && (
              <div className="mt-6 border-l-2 pl-4" style={{ borderColor: correct ? '#56674a' : 'var(--alert)' }} aria-live="polite">
                <p className="mono text-ink-1">{correct ? 'Correct' : 'Not quite'}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#2c302a]">{q.explain}</p>
                <div className="mt-4 flex flex-wrap items-center gap-5">
                  <button type="button" className="btn text-ink-1" onClick={nextQ} autoFocus>
                    {i + 1 >= qs.length ? 'See result' : 'Next question'} →
                  </button>
                  {q.link && <Link href={q.link.href} className="mono-sm link-u text-[#5b5f57]">{q.link.label} ↗</Link>}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function Challenges({ tech, events, countries }: { tech: GTech[]; events: GEvent[]; countries: GCountry[] }) {
  const { progress, play } = useExperience();
  const [run, setRun] = useState<{ id: GameId; qs: Q[]; key: number } | null>(null);
  const runs = useRef(0);
  const start = (id: GameId) => {
    play('open');
    setRun({ id, qs: build(id, tech, events, countries), key: ++runs.current });
  };
  const bests = useMemo(() => progress.games, [progress.games]);

  if (run) return <Game key={run.key} id={run.id} qs={run.qs} onExit={() => setRun(null)} />;

  return (
    <ul className="grid gap-px border border-[var(--line-dark)] bg-[var(--line-dark)] md:grid-cols-2 xl:grid-cols-3">
      {GAMES.map((g) => (
        <li key={g.id} className="bg-paper">
          <button type="button" onClick={() => start(g.id)} className="group flex h-full w-full flex-col p-7 text-left transition-colors hover:bg-ink-1 hover:text-paper" data-cursor="card" data-cursor-label="Start">
            <span className="mono-sm text-[var(--alert)] group-hover:text-signal">Challenge {g.n}</span>
            <span className="mt-3 font-display text-[clamp(30px,2.6vw,42px)] leading-[1]">{g.title}</span>
            <span className="mt-3 text-[15px] leading-relaxed opacity-80">{g.brief}</span>
            <span className="mono-sm mt-auto flex items-center justify-between pt-8 opacity-70">
              <span>{g.rounds} questions · hints available</span>
              <span>{bests[g.id] !== undefined ? `Best ${Math.round(bests[g.id] * 100)}%` : 'Not played'}</span>
            </span>
          </button>
        </li>
      ))}
      <li className="flex flex-col justify-between bg-paper p-7">
        <p className="mono-sm text-[#5b5f57]">About these challenges</p>
        <p className="mt-3 text-[14px] leading-relaxed text-[#3e423b]">
          Every question is generated from the WARFRONT library, timeline and country list, and each answer links back to its source page. Nothing is
          locked behind a score; your results are saved only in this browser.
        </p>
        <Link href="/field-log" className="mono-sm link-u mt-6 self-start text-ink-1">Your field log →</Link>
      </li>
    </ul>
  );
}
