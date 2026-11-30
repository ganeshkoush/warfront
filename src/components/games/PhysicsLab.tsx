'use client';

/**
 * Projectile Lab — gravity, air resistance and wind, with a generic 1 kg ball.
 * Five levels, each asking you to land the ball in a zone by adjusting one control. Every zone is
 * computed by simulating a reference solution, so each level is solvable and teaches one idea:
 * two angles reach the same distance; drag lowers the best angle; wind; launch speed; gravity.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { simulate, type Launch, type Flight } from './physics';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';

type Knob = 'angle' | 'speed';
interface Level {
  title: string;
  lesson: string;
  base: Launch;
  knob: Knob;
  min: number;
  max: number;
  start: number;
  /** a value of the knob that lands in the zone; the zone is built around its range */
  solution: number;
  width: number; // zone width as a fraction of the solution's range
}

const EARTH = 9.81;

const LEVELS: Level[] = [
  { title: 'No air', lesson: 'Without air resistance, two launch angles that add up to 90° land at the same distance — 30° and 60°, for example.', base: { angle: 45, speed: 30, gravity: EARTH, wind: 0, drag: false }, knob: 'angle', min: 5, max: 85, start: 45, solution: 30, width: 0.06 },
  { title: 'Add air', lesson: 'Drag takes away speed throughout the flight, so the longest throw comes from an angle below 45°.', base: { angle: 45, speed: 70, gravity: EARTH, wind: 0, drag: true }, knob: 'angle', min: 5, max: 85, start: 45, solution: 38, width: 0.035 },
  { title: 'Tailwind', lesson: 'A tailwind reduces the air speed of the ball, so it loses less energy to drag and carries further.', base: { angle: 45, speed: 50, gravity: EARTH, wind: 10, drag: true }, knob: 'angle', min: 5, max: 85, start: 60, solution: 30, width: 0.05 },
  { title: 'Headwind', lesson: 'Into a headwind, drag grows with the square of air speed — a little extra launch speed buys back less range than you might expect.', base: { angle: 40, speed: 50, gravity: EARTH, wind: -12, drag: true }, knob: 'speed', min: 10, max: 90, start: 30, solution: 58, width: 0.05 },
  { title: 'On the Moon', lesson: 'With one-sixth of Earth’s gravity and no atmosphere, the same throw goes about six times as far.', base: { angle: 45, speed: 15, gravity: 1.62, wind: 0, drag: false }, knob: 'angle', min: 5, max: 85, start: 20, solution: 60, width: 0.05 },
];

function Plot({ flight, ghost, zone, xMax, yMax }: { flight: Flight | null; ghost: Flight | null; zone: [number, number]; xMax: number; yMax: number }) {
  const W = 720;
  const H = 300;
  const pad = 28;
  const sx = (x: number) => pad + (x / xMax) * (W - pad * 2);
  const sy = (y: number) => H - pad - (y / yMax) * (H - pad * 2);
  const path = (f: Flight) => f.points.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join('');
  const ref = useRef<SVGPathElement>(null);
  // Draw the flight out over ~1 s (attribute tween, so it is smooth).
  useEffect(() => {
    const p = ref.current;
    if (!p || motionLevel() === 'off') return;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 1100);
      p.setAttribute('stroke-dashoffset', String(1 - k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    p.setAttribute('stroke-dashoffset', '1');
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [flight]);
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round((xMax / 5) * i));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={flight ? `Ball landed at ${flight.range.toFixed(1)} metres; the target zone is ${zone[0].toFixed(0)} to ${zone[1].toFixed(0)} metres.` : 'Launch to see the flight path.'}>
      <rect x={sx(zone[0])} y={sy(0) - 6} width={sx(zone[1]) - sx(zone[0])} height={8} fill="#8fbf7a" fillOpacity=".5" />
      <text x={(sx(zone[0]) + sx(zone[1])) / 2} y={sy(0) - 12} textAnchor="middle" fontSize="11" fill="#8fbf7a" fontFamily="var(--font-mono)">
        zone
      </text>
      <line x1={pad} x2={W - pad} y1={sy(0)} y2={sy(0)} stroke="#8b8e86" />
      {ticks.map((t) => (
        <text key={t} x={sx(t)} y={H - 8} textAnchor="middle" fontSize="10" fill="#8b8e86" fontFamily="var(--font-mono)">
          {t} m
        </text>
      ))}
      {ghost && <path d={path(ghost)} fill="none" stroke="#c8bfa8" strokeOpacity=".45" strokeDasharray="4 5" />}
      {flight && <path ref={ref} d={path(flight)} fill="none" stroke="#d55d51" strokeWidth={2.5} pathLength={1} strokeDasharray="1" strokeDashoffset={0} />}
      {flight && <circle cx={sx(flight.range)} cy={sy(0)} r={5} fill="#d55d51" />}
    </svg>
  );
}

export default function PhysicsLab({ daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const [lv, setLv] = useState(0);
  const [value, setValue] = useState(LEVELS[0].start);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [tries, setTries] = useState(0);
  const [log, setLog] = useState<{ ok: boolean; tries: number }[]>([]);
  const level = LEVELS[lv];

  // Target zone from the reference solution.
  const zone = useMemo<[number, number]>(() => {
    if (!level) return [0, 0];
    const r = simulate({ ...level.base, [level.knob]: level.solution }).range;
    return [r * (1 - level.width), r * (1 + level.width)];
  }, [level]);
  const xMax = Math.max(zone[1] * 1.35, flight?.range ?? 0);
  const yMax = Math.max(xMax * 0.35, (flight?.maxHeight ?? 0) * 1.15);
  const launch = (): Launch => ({ ...level.base, [level.knob]: value });
  const ghost = level?.base.drag && flight ? simulate({ ...launch(), drag: false }) : null;
  const hit = flight != null && flight.range >= zone[0] && flight.range <= zone[1];

  const fire = () => {
    const f = simulate(launch());
    setFlight(f);
    setTries((t) => t + 1);
    const ok = f.range >= zone[0] && f.range <= zone[1];
    play(ok ? 'correct' : 'tick');
  };
  const advance = (ok: boolean) => {
    setLog((l) => [...l, { ok, tries }]);
    setFlight(null);
    setTries(0);
    const n = lv + 1;
    setLv(n);
    if (LEVELS[n]) setValue(LEVELS[n].start);
  };

  if (!level) {
    const reviews: Review[] = LEVELS.map((l, k) => ({
      label: `${l.title}${log[k]?.ok ? ` — in ${log[k].tries} launch${log[k].tries === 1 ? '' : 'es'}` : ' — skipped'}`,
      ok: !!log[k]?.ok,
      explain: l.lesson,
      link: { href: 'https://en.wikipedia.org/wiki/Projectile_motion', label: 'Projectile motion (Wikipedia)' },
    }));
    return (
      <GameShell n="03" title="Projectile Lab" onExit={onExit}>
        <Result id="physics" daily={daily} score={log.filter((l) => l.ok).length} of={LEVELS.length} reviews={reviews} onAgain={onAgain} onExit={onExit} note="Real flight also depends on spin, the shape of the object and air density changing with height — this lab keeps to the core ideas." />
      </GameShell>
    );
  }

  return (
    <GameShell n="03" title="Projectile Lab" status={`Level ${lv + 1} / ${LEVELS.length} · ${level.title}`} onExit={onExit}>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Plot flight={flight} ghost={ghost} zone={zone} xMax={xMax} yMax={yMax} />
          <p className="mono-sm mt-1 text-steel">
            {level.base.drag ? 'Solid: with air · dashed: same launch without air · ' : 'No air resistance · '}
            gravity {level.base.gravity} m/s²{level.base.wind ? ` · wind ${level.base.wind > 0 ? '+' : ''}${level.base.wind} m/s (${level.base.wind > 0 ? 'tailwind' : 'headwind'})` : ''}
          </p>
        </div>
        <div className="lg:col-span-4">
          <p className="text-[15px] text-sand">
            Land the ball in the zone ({zone[0].toFixed(0)}–{zone[1].toFixed(0)} m) by changing the launch {level.knob}.
          </p>
          <label className="mt-5 block">
            <span className="mono-sm flex justify-between text-steel">
              <span>Launch {level.knob}</span>
              <span className="text-paper">{level.knob === 'angle' ? `${value}°` : `${value} m/s`}</span>
            </span>
            <input type="range" min={level.min} max={level.max} value={value} onChange={(e) => setValue(Number(e.target.value))} className="mt-2 w-full accent-[var(--signal)]" />
          </label>
          <p className="mono-sm mt-2 text-steel">Fixed: {level.knob === 'angle' ? `speed ${level.base.speed} m/s` : `angle ${level.base.angle}°`} · 1 kg ball, 12 cm</p>
          <button type="button" onClick={fire} className="btn mt-5 w-full justify-center text-paper">
            Launch
          </button>
          {flight && (
            <div className="mt-4" aria-live="polite">
              <p className="text-[15px] text-paper">
                Landed at {flight.range.toFixed(1)} m · peak {flight.maxHeight.toFixed(1)} m · {flight.time.toFixed(1)} s
              </p>
              {hit ? (
                <>
                  <p className="mt-2 text-[14px] text-[#8fbf7a]">In the zone. {level.lesson}</p>
                  <button type="button" onClick={() => advance(true)} className="btn mt-3 text-paper" autoFocus>
                    Next level →
                  </button>
                </>
              ) : (
                <p className="mt-2 text-[14px] text-sand">{flight.range < zone[0] ? 'Short' : 'Long'} by {Math.abs(flight.range - (flight.range < zone[0] ? zone[0] : zone[1])).toFixed(1)} m. Try again.</p>
              )}
            </div>
          )}
          {!hit && tries >= 3 && (
            <button type="button" onClick={() => advance(false)} className="mono-sm link-u mt-4 text-steel">
              Skip this level
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
}
