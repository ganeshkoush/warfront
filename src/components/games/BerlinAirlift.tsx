'use client';

/**
 * Berlin Airlift (1948–49) — a real-time air-traffic and logistics game. Route transports arriving
 * along the three air corridors to Tempelhof, Gatow and (from day 3) Tegel, so that every aircraft
 * finds a free runway: one chance to land, as under the post–"Black Friday" rules. Keep the city's
 * food and coal stocks above zero through five days drawn from the real operation.
 * History: Wikipedia, "Berlin Blockade" (24 June 1948 – 12 May 1949; airlift to 30 Sep 1949).
 */
import { useRef, useState } from 'react';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { cls } from '@/lib/format';
import { useGameLoop, useKeys } from './engine/loop';
import { Juice, C } from './engine/juice';
import { Stage, Card, Gauge } from './engine/Stage';
import { createAirlift, stepAirlift, assign, cycleSelect, freeRunway, DAYS, DAY_LENGTH, W, H, CORRIDORS, FIX, FIELD_KEYS, type Airlift, type FieldId } from './airlift';

const KEY_FIELD: Record<string, FieldId> = { Digit1: 'tempelhof', Digit2: 'gatow', Digit3: 'tegel', Numpad1: 'tempelhof', Numpad2: 'gatow', Numpad3: 'tegel' };
const FIELD_NAME: Record<FieldId, string> = { tempelhof: 'Tempelhof', gatow: 'Gatow', tegel: 'Tegel' };
const CARGO_COLOR = { food: C.amber, coal: '#9aa3ad' };

export default function BerlinAirlift({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const [dayIdx, setDayIdx] = useState(0);
  const state = useRef<Airlift>(createAirlift(seed, 0));
  const juice = useRef(new Juice(false));
  const [hud, setHud] = useState({ food: 70, coal: 70, time: 0, landed: 0, missed: 0, selected: false });
  const [phase, setPhase] = useState<'brief' | 'play' | 'paused' | 'dayEnd' | 'done'>('brief');
  const [results, setResults] = useState<{ day: number; ok: boolean; landed: number; missed: number }[]>([]);

  const begin = () => {
    juice.current.calm = motionLevel() !== 'full';
    state.current.paused = false;
    setPhase('play');
    play('open');
  };
  const pause = () => {
    if (phase !== 'play') return;
    state.current.paused = true;
    setPhase('paused');
  };
  const resume = () => {
    state.current.paused = false;
    setPhase('play');
  };

  const doAssign = (f: FieldId) => {
    const s = state.current;
    if (s.paused || s.over) return;
    const p = assign(s, f);
    if (p) {
      play('blip');
      juice.current.pop(p.x, p.y - 12, `→ ${s.fields[f].name}`, C.paper);
    } else play('wrong');
  };

  useKeys((code) => {
    if (code === 'KeyP' || code === 'Escape') return phase === 'play' ? pause() : phase === 'paused' ? resume() : undefined;
    if (phase !== 'play') return;
    if (KEY_FIELD[code]) doAssign(KEY_FIELD[code]);
    else if (code === 'Tab' || code === 'KeyQ' || code === 'Space') {
      cycleSelect(state.current);
      play('tick');
    }
  });


  const finishDay = (s: Airlift) => {
    const ok = !s.failed;
    setResults((r) => [...r, { day: s.day.n, ok, landed: s.landed, missed: s.missed }]);
    play(ok ? 'correct' : 'wrong');
    setPhase(dayIdx + 1 >= DAYS.length ? 'done' : 'dayEnd');
  };

  const canvas = useGameLoop(state, {
    w: W,
    h: H,
    update: (s, dt) => {
      stepAirlift(s, dt);
      const j = juice.current;
      for (const e of s.log) {
        if (e.kind === 'landed' && e.plane) {
          j.burst(e.plane.x, e.plane.y, 10, CARGO_COLOR[e.plane.cargo], 50, 0.6, 2);
          j.pop(e.plane.x, e.plane.y - 14, e.plane.cargo === 'food' ? '+ food' : '+ coal', C.good);
          play('thud');
        } else if (e.kind === 'missed' && e.plane) {
          j.pop(e.plane.x, e.plane.y - 14, e.field ? 'Runway busy — missed approach' : 'No airfield — returns home', C.signal);
          j.shake(3, 0.2);
          play('alarm');
        } else if (e.kind === 'fog' && e.field) {
          const f = s.fields[e.field];
          j.pop(f.x, f.y - 30, 'Fog — slower landings', C.sand);
        } else if (e.kind === 'repair' && e.field) {
          const f = s.fields[e.field];
          j.pop(f.x, f.y - 30, 'Runway closed for repair', C.sand);
        }
      }
      s.log.length = 0;
      j.update(dt);
      if (s.over) queueMicrotask(() => finishDay(s));
    },
    draw: (ctx, s, w, h) => drawAirlift(ctx, s, w, h, juice.current),
    onHud: (s) => setHud({ food: s.food, coal: s.coal, time: s.time, landed: s.landed, missed: s.missed, selected: s.selected != null }),
  });

  const nextDay = () => {
    const i = dayIdx + 1;
    setDayIdx(i);
    state.current = createAirlift(seed, i);
    setHud({ food: 70, coal: 70, time: 0, landed: 0, missed: 0, selected: false });
    setPhase('brief');
  };

  const onPointer = (type: 'down' | 'move' | 'up', x: number, y: number) => {
    if (type !== 'down' || phase !== 'play') return;
    const s = state.current;
    // click a field → assign the selected (or next) plane; click a plane → select it
    for (const id of FIELD_KEYS) {
      const f = s.fields[id];
      if (f.open && Math.hypot(f.x - x, f.y - y) < 30) return doAssign(id);
    }
    const near = s.planes.filter((p) => p.phase === 'inbound' && !p.field).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (near && Math.hypot(near.x - x, near.y - y) < 40) {
      s.selected = near.id;
      play('tick');
    }
  };

  const day = DAYS[dayIdx];
  if (phase === 'done') {
    const score = results.filter((r) => r.ok).length;
    const reviews: Review[] = results.map((r) => {
      const d = DAYS[r.day - 1];
      return { label: `Day ${r.day} · ${d.title} (${d.when}) — ${r.ok ? 'city supplied' : 'stocks ran out'}`, ok: r.ok, explain: `${r.landed} landings, ${r.missed} missed approaches. ${d.brief}` };
    });
    reviews.push({ label: 'The real operation', ok: true, explain: 'The airlift ran from 26 June 1948 to 30 September 1949. American and British aircraft landed in Berlin more than 200,000 times; by the end of August 1948 it was already delivering over 4,500 tons a day.', link: { href: 'https://en.wikipedia.org/wiki/Berlin_Blockade', label: 'Wikipedia — Berlin Blockade' } });
    return (
      <GameShell n="08" title="Berlin Airlift" onExit={onExit}>
        <Result id="airlift" score={score} of={DAYS.length} reviews={reviews} onAgain={onAgain} onExit={onExit} daily={daily} note="Scored by days on which the city's food and coal never ran out. Stocks and timings are simplified; the corridors, airfields and rules are historical." />
      </GameShell>
    );
  }

  const t = Math.max(0, DAY_LENGTH - hud.time);
  return (
    <GameShell n="08" title="Berlin Airlift" onExit={onExit} status={`Day ${day.n} / ${DAYS.length}`}>
      <div className="grid grid-cols-2 gap-4 border-b border-[var(--line)] pb-4 sm:grid-cols-5">
        <Gauge label="Food" value={`${Math.round(hud.food)}%`} warn={hud.food < 25} />
        <Gauge label="Coal" value={`${Math.round(hud.coal)}%`} warn={hud.coal < 25} />
        <Gauge label="Landed" value={hud.landed} />
        <Gauge label="Missed" value={hud.missed} warn={hud.missed > 3} />
        <Gauge label="Day ends in" value={`${Math.ceil(t)} s`} />
      </div>
      <Stage
        canvas={canvas}
        w={W}
        h={H}
        className="mt-4"
        label="Map of the three air corridors into West Berlin, with transports flying toward the city and its airfields Tempelhof, Gatow and Tegel."
        onPointer={onPointer}
        overlay={
          phase === 'brief' ? (
            <Card kicker={`Day ${day.n} · ${day.when}`} title={day.title} action={dayIdx === 0 ? 'Start the airlift' : `Start day ${day.n}`} onAction={begin}>
              <p>{day.brief}</p>
              {dayIdx === 0 && (
                <p className="mono-sm text-steel">
                  Click a transport, then an airfield — or press 1 Tempelhof · 2 Gatow · 3 Tegel to route the next aircraft. Tab cycles aircraft. Each landing blocks its runway for a few seconds: space them out. P pauses.
                </p>
              )}
            </Card>
          ) : phase === 'paused' ? (
            <Card kicker="Paused" title="Air bridge on hold" action="Resume" onAction={resume} />
          ) : phase === 'dayEnd' ? (
            <Card kicker={`Day ${day.n} complete`} title={results.at(-1)?.ok ? 'The city held' : 'Stocks ran out'} action={`Day ${day.n + 1}: ${DAYS[dayIdx + 1].title}`} onAction={nextDay}>
              <p>
                {results.at(-1)?.landed} landings, {results.at(-1)?.missed} missed approaches.
              </p>
            </Card>
          ) : null
        }
        touch={
          <div className="flex flex-wrap gap-2">
            {FIELD_KEYS.map((f, i) => (
              <button key={f} type="button" disabled={!day.fields.includes(f)} onClick={() => doAssign(f)} className={cls('mono-sm h-12 flex-1 border border-[var(--line)] bg-ink-1 px-3 text-paper disabled:opacity-30')}>
                {i + 1} · {FIELD_NAME[f]}
              </button>
            ))}
          </div>
        }
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="mono-sm text-steel">
          <span style={{ color: C.amber }}>●</span> food <span className="ml-3" style={{ color: '#9aa3ad' }}>●</span> coal · keys 1 2 3 route · Tab select · P pause
        </p>
        {phase === 'play' && (
          <button type="button" onClick={pause} className="mono-sm link-u text-sand hover:text-paper">
            Pause
          </button>
        )}
      </div>
    </GameShell>
  );
}

function drawAirlift(ctx: CanvasRenderingContext2D, s: Airlift, w: number, h: number, j: Juice) {
  ctx.save();
  j.applyShake(ctx);
  // Soviet zone background with a faint grid
  ctx.fillStyle = '#121612';
  ctx.fillRect(-10, -10, w + 20, h + 20);
  ctx.strokeStyle = 'rgba(233,232,224,.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.font = '11px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(233,232,224,.28)';
  ctx.textAlign = 'left';
  ctx.fillText('SOVIET ZONE', 300, 520);
  ctx.fillText('FROM WEST GERMANY →', 12, 24);

  // corridors (20 miles wide in reality; drawn as bands)
  const names = ['Northern corridor · Hamburg', 'Central corridor · Hannover', 'Southern corridor · Frankfurt'];
  CORRIDORS.forEach(([x, y], i) => {
    ctx.strokeStyle = 'rgba(57,135,229,.10)';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(FIX[0], FIX[1]);
    ctx.stroke();
    ctx.fillStyle = 'rgba(233,232,224,.4)';
    ctx.fillText(names[i], 16, y + (i === 0 ? 26 : i === 2 ? -24 : -22));
  });
  ctx.lineCap = 'butt';

  // West Berlin
  ctx.fillStyle = '#1d241d';
  ctx.strokeStyle = 'rgba(233,232,224,.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(752, 275, 118, 130, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(233,232,224,.5)';
  ctx.textAlign = 'center';
  ctx.fillText('WEST BERLIN', 760, 420);

  // decision fix
  ctx.strokeStyle = C.signal;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(FIX[0], FIX[1], 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = C.signal;
  ctx.fillText('ROUTE BEFORE HERE', FIX[0], FIX[1] + 32);

  // airfields
  for (const id of FIELD_KEYS) {
    const f = s.fields[id];
    ctx.globalAlpha = f.open ? 1 : 0.25;
    const fog = f.fogUntil > s.time;
    if (fog) {
      ctx.fillStyle = 'rgba(201,192,169,.12)';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    f.runways.forEach((busy, r) => {
      const closed = f.closedUntil[r] > s.time;
      const remain = Math.max(0, busy - s.time);
      const y = f.y - 6 + r * 12 - (f.runways.length - 1) * 6;
      ctx.fillStyle = closed ? C.signal : remain > 0 ? C.amber : C.good;
      ctx.fillRect(f.x - 22, y - 2.5, 44, 5);
      if (remain > 0 && !closed) {
        ctx.fillStyle = 'rgba(8,11,9,.7)';
        ctx.fillRect(f.x - 22 + 44 * (1 - remain / (f.occ * 1.7)), y - 2.5, 44 * (remain / (f.occ * 1.7)), 5);
      }
    });
    ctx.fillStyle = C.paper;
    ctx.font = '600 12px ui-monospace, Menlo, monospace';
    const key = FIELD_KEYS.indexOf(id) + 1;
    ctx.fillText(`${key} ${f.name.toUpperCase()}`, f.x, f.y + (f.runways.length > 1 ? 26 : 20));
    if (!f.open) ctx.fillText('(opens day 3)', f.x, f.y + 34);
    else if (freeRunway(f, s.time) < 0) {
      ctx.fillStyle = C.signal;
      ctx.fillText('BUSY', f.x, f.y - 22);
    }
    ctx.globalAlpha = 1;
  }

  // planes
  ctx.font = '11px ui-monospace, Menlo, monospace';
  for (const p of s.planes) {
    let angle: number;
    if (p.phase === 'inbound') angle = Math.atan2(FIX[1] - CORRIDORS[p.corridor][1], FIX[0] - CORRIDORS[p.corridor][0]);
    else if (p.phase === 'final' && p.field) angle = Math.atan2(s.fields[p.field].y - FIX[1], s.fields[p.field].x - FIX[0]);
    else if (p.phase === 'missed') angle = Math.PI;
    else angle = 0;
    if (p.field && p.phase === 'inbound') {
      const f = s.fields[p.field];
      ctx.strokeStyle = 'rgba(233,232,224,.18)';
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(FIX[0], FIX[1]);
      ctx.lineTo(f.x, f.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const alpha = p.phase === 'landed' ? Math.max(0, 1 - p.anim) : 1;
    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = p.phase === 'missed' ? C.signal : CARGO_COLOR[p.cargo];
    // simple transport silhouette: fuselage + straight wing + tail
    ctx.fillRect(-9, -1.6, 18, 3.2);
    ctx.fillRect(-2, -10, 4, 20);
    ctx.fillRect(-9, -4.5, 2.5, 9);
    ctx.restore();
    if (s.selected === p.id) {
      ctx.strokeStyle = C.paper;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.phase === 'inbound' && !p.field) {
      // urgency ring as it nears the fix
      if (p.t > 0.7) {
        ctx.strokeStyle = C.signal;
        ctx.globalAlpha = alpha * (0.4 + 0.6 * Math.abs(Math.sin(s.time * 8)));
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  j.drawParticles(ctx);
  ctx.restore();
  j.drawOverlay(ctx, w, h);
}
