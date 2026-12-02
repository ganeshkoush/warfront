'use client';

/**
 * The simulations hub on /challenges. Each game is its own lazily loaded chunk (next/dynamic), so
 * opening the page downloads only this list. The daily challenge picks a game and a seed from the
 * date — same puzzle for everyone that day, no server needed.
 */
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useExperience } from '@/lib/experience/Experience';
import { seedOf, todayKey } from './rng';
import { GAMES as LIST, type GameId as Id } from './catalog';
import type { SilTech } from './SilhouetteSky';
import type { TEvent, TTech } from './TimelineGames';
import { Briefing } from './HowToPlay';

const loading = () => <p className="mono-sm animate-pulse border border-[var(--line)] bg-ink-0 p-8 text-steel">Loading simulation…</p>;
const RadarOperator = dynamic(() => import('./RadarOperator'), { loading });
const SilhouetteSky = dynamic(() => import('./SilhouetteSky'), { loading });
const PhysicsLab = dynamic(() => import('./PhysicsLab'), { loading });
const CarrierDeck = dynamic(() => import('./CarrierDeck'), { loading });
const OrderTimeline = dynamic(() => import('./TimelineGames').then((m) => m.OrderTimeline), { loading });
const PlaceInTime = dynamic(() => import('./TimelineGames').then((m) => m.PlaceInTime), { loading });
const BritainScenario = dynamic(() => import('./BritainScenario'), { loading });
const BerlinAirlift = dynamic(() => import('./BerlinAirlift'), { loading });
const AerialRefuel = dynamic(() => import('./AerialRefuel'), { loading });
const CarrierLanding = dynamic(() => import('./CarrierLanding'), { loading });
const SonarWatch = dynamic(() => import('./SonarWatch'), { loading });
const SearchRescue = dynamic(() => import('./SearchRescue'), { loading });
const CodeRoom = dynamic(() => import('./CodeRoom'), { loading });


const noSub = () => () => {};

export function Simulations({ sil, events, tech }: { sil: SilTech[]; events: TEvent[]; tech: TTech[] }) {
  const { progress, play } = useExperience();
  const today = useSyncExternalStore(noSub, () => todayKey(), () => '');
  const [run, setRun] = useState<{ id: Id; seed: number; daily?: string } | null>(null);
  // A game opens on its mission briefing first; "Start mission" begins play.
  const [briefed, setBriefed] = useState(false);

  // Today's game: rotate through the list by day number.
  const dayIndex = today ? Math.floor(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) / 86400000) : 0;
  const dailyGame = LIST[dayIndex % LIST.length];
  const dailyKey = today ? `daily:${today}` : '';
  const dailyDone = dailyKey && progress.games[dailyKey] !== undefined;

  const start = (id: Id, daily = false) => {
    setBriefed(false);
    setRun({ id, seed: daily ? seedOf(today) : Math.floor(Math.random() * 2 ** 31), daily: daily ? dailyKey : undefined });
    window.scrollTo({ top: (document.getElementById('simulations')?.offsetTop ?? 0) - 80 });
  };

  // Deep link from search: /challenges?play=airlift opens that simulation once.
  const deepLinked = useRef(false);
  useEffect(() => {
    if (deepLinked.current) return;
    deepLinked.current = true;
    const id = new URLSearchParams(window.location.search).get('play');
    if (id && LIST.some((g) => g.id === id)) queueMicrotask(() => start(id as Id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount
  }, []);

  if (run && !briefed) {
    const info = LIST.find((g) => g.id === run.id)!;
    return (
      <div id="simulations">
        <Briefing
          g={info}
          daily={Boolean(run.daily)}
          onBack={() => setRun(null)}
          onStart={() => {
            play('open');
            setBriefed(true);
          }}
        />
      </div>
    );
  }

  if (run) {
    const common = { seed: run.seed, daily: run.daily, onExit: () => setRun(null), onAgain: () => setRun({ id: run.id, seed: Math.floor(Math.random() * 2 ** 31) }) };
    const key = `${run.id}-${run.seed}`;
    return (
      <div id="simulations">
        {run.id === 'radar' && <RadarOperator key={key} {...common} />}
        {run.id === 'silhouette2' && <SilhouetteSky key={key} {...common} pool={sil} />}
        {run.id === 'physics' && <PhysicsLab key={key} {...common} />}
        {run.id === 'deck' && <CarrierDeck key={key} {...common} />}
        {run.id === 'order' && <OrderTimeline key={key} {...common} events={events} />}
        {run.id === 'place' && <PlaceInTime key={key} {...common} tech={tech} />}
        {run.id === 'britain' && <BritainScenario key={key} {...common} />}
        {run.id === 'airlift' && <BerlinAirlift key={key} {...common} />}
        {run.id === 'refuel' && <AerialRefuel key={key} {...common} />}
        {run.id === 'landing' && <CarrierLanding key={key} {...common} />}
        {run.id === 'sonar' && <SonarWatch key={key} {...common} />}
        {run.id === 'sar' && <SearchRescue key={key} {...common} />}
        {run.id === 'cipher' && <CodeRoom key={key} {...common} />}
      </div>
    );
  }

  return (
    <div id="simulations">
      {/* Daily challenge */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-ink-1 bg-ink-1 px-6 py-5 text-paper">
        <div>
          <p className="mono-sm text-signal">Daily challenge{today && ` · ${new Date(today + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`}</p>
          <p className="mt-1 font-display text-[30px] leading-none">{dailyGame.title}</p>
          <p className="mono-sm mt-2 text-steel">Same puzzle for everyone today · {Object.keys(progress.games).filter((k) => k.startsWith('daily:')).length} daily challenges completed</p>
        </div>
        <button type="button" onClick={() => start(dailyGame.id, true)} disabled={!today} className="btn text-paper">
          {dailyDone ? `Done — ${Math.round(progress.games[dailyKey] * 100)}% · play again` : 'Play today’s challenge →'}
        </button>
      </div>

      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {LIST.map((g) => {
          const best = progress.games[g.id];
          return (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => start(g.id)}
                className="game-card group relative flex h-full w-full flex-col overflow-hidden border border-[var(--line)] bg-ink-0 p-7 text-left text-paper"
                data-cursor="card"
                data-cursor-label="Brief"
              >
                <span aria-hidden="true" className="pointer-events-none absolute -right-3 -top-6 font-display text-[120px] leading-none text-paper/[0.04] transition-colors duration-500 group-hover:text-signal/10">
                  {g.n}
                </span>
                <span className="mono-sm flex items-center gap-3 text-steel">
                  <span className="text-signal">Sim {g.n}</span>
                  <span className="border border-[var(--line)] px-2 py-0.5">{g.how.kind}</span>
                  <span>~{g.how.minutes} min</span>
                </span>
                <span className="mt-4 font-display text-[clamp(28px,2.4vw,38px)] leading-[1]">{g.title}</span>
                <span className="mt-3 text-[15px] leading-relaxed text-sand">{g.brief}</span>
                <span className="mt-auto pt-8">
                  <span className="mono-sm flex items-center justify-between gap-4 text-steel">
                    <span>{g.teaches}</span>
                    <span className={best !== undefined ? 'text-paper' : ''}>{best !== undefined ? `Best ${Math.round(best * 100)}%` : 'Not played'}</span>
                  </span>
                  <span className="mt-3 block h-[3px] w-full bg-[var(--line)]" aria-hidden="true">
                    <span className="block h-full bg-signal transition-[width] duration-700" style={{ width: `${Math.round((best ?? 0) * 100)}%` }} />
                  </span>
                  <span className="mono-sm mt-4 flex items-center gap-2 text-paper opacity-70 transition-opacity group-hover:opacity-100">
                    Open briefing <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">→</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
