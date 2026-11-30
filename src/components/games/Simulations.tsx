'use client';

/**
 * The simulations hub on /challenges. Each game is its own lazily loaded chunk (next/dynamic), so
 * opening the page downloads only this list. The daily challenge picks a game and a seed from the
 * date — same puzzle for everyone that day, no server needed.
 */
import dynamic from 'next/dynamic';
import { useState, useSyncExternalStore } from 'react';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import { seedOf, todayKey } from './rng';
import type { SilTech } from './SilhouetteSky';
import type { TEvent, TTech } from './TimelineGames';

const loading = () => <p className="mono-sm animate-pulse border border-[var(--line)] bg-ink-0 p-8 text-steel">Loading simulation…</p>;
const RadarOperator = dynamic(() => import('./RadarOperator'), { loading });
const SilhouetteSky = dynamic(() => import('./SilhouetteSky'), { loading });
const PhysicsLab = dynamic(() => import('./PhysicsLab'), { loading });
const CarrierDeck = dynamic(() => import('./CarrierDeck'), { loading });
const OrderTimeline = dynamic(() => import('./TimelineGames').then((m) => m.OrderTimeline), { loading });
const PlaceInTime = dynamic(() => import('./TimelineGames').then((m) => m.PlaceInTime), { loading });
const BritainScenario = dynamic(() => import('./BritainScenario'), { loading });

type Id = 'radar' | 'silhouette2' | 'physics' | 'deck' | 'order' | 'place' | 'britain';

const LIST: { id: Id; n: string; title: string; brief: string; teaches: string }[] = [
  { id: 'radar', n: '01', title: 'Radar Operator', brief: 'Read speed, altitude, echo and transponder replies on a sweeping scope, and classify each contact.', teaches: 'How radar and IFF work' },
  { id: 'silhouette2', n: '02', title: 'Identify the Silhouette 2.0', brief: 'Real aircraft silhouettes bank and turn against skies from dawn to night. Three levels, timer and streaks.', teaches: 'Aircraft recognition' },
  { id: 'physics', n: '03', title: 'Projectile Lab', brief: 'Gravity, air resistance and wind: land a ball in the zone across five levels — including one on the Moon.', teaches: 'Projectile physics' },
  { id: 'deck', n: '04', title: 'Carrier Deck Control', brief: 'Sequence a catapult launch, keep the landing area clear and time the hook to catch the wire.', teaches: 'Launch and recovery at sea' },
  { id: 'order', n: '05', title: 'Order the Timeline', brief: 'Drag five events from different eras into chronological order.', teaches: 'Military history' },
  { id: 'place', n: '06', title: 'Place it in Time', brief: 'Drop aircraft, ships and vehicles into the period they first flew, sailed or entered service.', teaches: 'Technology through time' },
  { id: 'britain', n: '07', title: 'Battle of Britain: the radar chain', brief: 'Four decisions from summer 1940, each followed by the historical record — and the debates.', teaches: 'The Dowding system' },
];

const noSub = () => () => {};

export function Simulations({ sil, events, tech }: { sil: SilTech[]; events: TEvent[]; tech: TTech[] }) {
  const { progress, play } = useExperience();
  const today = useSyncExternalStore(noSub, () => todayKey(), () => '');
  const [run, setRun] = useState<{ id: Id; seed: number; daily?: string } | null>(null);

  // Today's game: rotate through the list by day number.
  const dayIndex = today ? Math.floor(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) / 86400000) : 0;
  const dailyGame = LIST[dayIndex % LIST.length];
  const dailyKey = today ? `daily:${today}` : '';
  const dailyDone = dailyKey && progress.games[dailyKey] !== undefined;

  const start = (id: Id, daily = false) => {
    play('open');
    setRun({ id, seed: daily ? seedOf(today) : Math.floor(Math.random() * 2 ** 31), daily: daily ? dailyKey : undefined });
    window.scrollTo({ top: (document.getElementById('simulations')?.offsetTop ?? 0) - 80 });
  };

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

      <ul className="mt-6 grid gap-px border border-[var(--line-dark)] bg-[var(--line-dark)] md:grid-cols-2 xl:grid-cols-3">
        {LIST.map((g) => (
          <li key={g.id} className="bg-paper">
            <button type="button" onClick={() => start(g.id)} className="group flex h-full w-full flex-col p-7 text-left transition-colors hover:bg-ink-1 hover:text-paper" data-cursor="card" data-cursor-label="Start" data-tilt="2">
              <span className="mono-sm text-[var(--alert)] group-hover:text-signal">Simulation {g.n}</span>
              <span className="mt-3 font-display text-[clamp(28px,2.4vw,38px)] leading-[1]">{g.title}</span>
              <span className="mt-3 text-[15px] leading-relaxed opacity-80">{g.brief}</span>
              <span className={cls('mono-sm mt-auto flex items-center justify-between gap-4 pt-8 opacity-70')}>
                <span>{g.teaches}</span>
                <span>{progress.games[g.id] !== undefined ? `Best ${Math.round(progress.games[g.id] * 100)}%` : 'Not played'}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
