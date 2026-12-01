'use client';

/**
 * Aerial Refuelling — a real-time flying game. Fly your probe into the tanker’s basket (the drogue)
 * at about two knots of closure, then hold position in the refuelling window until full.
 * Generic aircraft; the technique and numbers follow Wikipedia, "Aerial refueling".
 */
import { useRef, useState } from 'react';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { useGameLoop, useKeys } from './engine/loop';
import { Juice, C } from './engine/juice';
import { Stage, Card, Gauge, DPad, HoldButton } from './engine/Stage';
import { mulberry32 } from './rng';
import { createRefuel, stepRefuel, LEVELS, KN, BASKET_R, MIN_CLOSE_KN, MAX_CLOSE_KN, type Refuel } from './refuel';

const W = 960;
const H = 540;

interface Cloud {
  x: number;
  y: number;
  z: number;
  r: number;
}

export default function AerialRefuel({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const [li, setLi] = useState(0);
  const state = useRef<Refuel>(createRefuel(seed, 0));
  const juice = useRef(new Juice(false));
  const clouds = useRef<Cloud[]>(makeClouds(seed));
  const [hud, setHud] = useState({ close: 0, dist: 14, fuel: 0, left: LEVELS[0].time, connected: false, offset: 0 });
  const [phase, setPhase] = useState<'brief' | 'play' | 'paused' | 'end' | 'done'>('brief');
  const [results, setResults] = useState<{ n: number; won: boolean; time: number; whips: number; misses: number }[]>([]);

  const keys = useKeys((code) => {
    if (code === 'KeyP' || code === 'Escape') {
      if (phase === 'play') {
        state.current.paused = true;
        setPhase('paused');
      } else if (phase === 'paused') {
        state.current.paused = false;
        setPhase('play');
      }
    }
  });

  const begin = () => {
    juice.current.calm = motionLevel() !== 'full';
    state.current.paused = false;
    setPhase('play');
    play('open');
  };

  const canvas = useGameLoop(state, {
    w: W,
    h: H,
    update: (s, dt) => {
      const k = keys.current;
      // arrows (or A/D) fly the probe; W / Shift adds closure, S drops back
      const ax = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
      const ay = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
      const thr = (k.has('KeyW') || k.has('ShiftLeft') || k.has('ShiftRight') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
      stepRefuel(s, dt, ax, ay, thr);
      const j = juice.current;
      for (const e of s.log) {
        if (e === 'contact') {
          j.pop(W / 2, H / 2 - 60, 'CONTACT — fuel flowing', C.good);
          j.burst(W / 2, H / 2, 14, C.good, 90);
          play('latch');
        } else if (e === 'whip') {
          j.pop(W / 2, H / 2 - 60, 'Too fast — hose whip, disconnect', C.signal);
          j.shake(10, 0.5);
          j.flash(C.signal, 0.25);
          play('alarm');
        } else if (e === 'soft') {
          j.pop(W / 2, H / 2 - 60, 'Too slow — no latch', C.amber);
          play('wrong');
        } else if (e === 'miss') {
          j.pop(W / 2, H / 2 - 60, 'Missed the basket — back off and line up', C.signal);
          j.shake(4, 0.25);
          play('whoosh');
        } else if (e === 'disconnect') {
          j.pop(W / 2, H / 2 - 60, 'Out of the window — disconnected', C.amber);
          play('wrong');
        } else if (e === 'full') play('achievement');
      }
      s.log.length = 0;
      // fuel droplets along the hose while connected
      if (s.connected && s.rand() < 0.5) j.puff(W / 2 + (s.rand() - 0.5) * 6, H / 2 - 20 - s.rand() * 40, 0, 60, 'rgba(224,167,58,.6)', 0.5, 1.6);
      j.update(dt);
      // clouds stream past
      for (const c of clouds.current) {
        c.z -= dt * 26;
        if (c.z < 2) {
          c.z = 240;
          c.x = (s.rand() - 0.5) * 120;
          c.y = (s.rand() - 0.5) * 60;
        }
      }
      if (s.over) queueMicrotask(() => endLevel(s));
    },
    draw: (ctx, s, w, h) => drawRefuel(ctx, s, w, h, juice.current, clouds.current),
    onHud: (s) => setHud({ close: s.vz * KN, dist: Math.max(0, s.z), fuel: s.fuel, left: Math.max(0, s.level.time - s.t), connected: s.connected, offset: Math.hypot(s.x - s.bx, s.y - s.by) }),
  });

  const endLevel = (s: Refuel) => {
    setResults((r) => (r.some((x) => x.n === s.level.n) ? r : [...r, { n: s.level.n, won: s.won, time: s.t, whips: s.whips, misses: s.misses }]));
    setPhase(li + 1 >= LEVELS.length ? 'done' : 'end');
  };
  const next = () => {
    const i = li + 1;
    setLi(i);
    state.current = createRefuel(seed, i);
    setPhase('brief');
  };

  const level = LEVELS[li];
  if (phase === 'done') {
    const reviews: Review[] = results.map((r) => ({
      label: `Level ${r.n} · ${LEVELS[r.n - 1].title} — ${r.won ? `full in ${Math.round(r.time)} s` : 'not filled in time'}`,
      ok: r.won,
      explain: `${r.whips} hose whips, ${r.misses} missed baskets. ${LEVELS[r.n - 1].brief}`,
    }));
    reviews.push({
      label: 'How it works for real',
      ok: true,
      explain: 'In probe-and-drogue refuelling the receiver pilot flies the probe into the basket with a closure of about two knots, pushing the hose several feet back into the tanker’s hose drum unit. Too little closure gives an incomplete connection; too much can set up a violent oscillation in the hose. The usual approach is from behind and slightly below.',
      link: { href: 'https://en.wikipedia.org/wiki/Aerial_refueling', label: 'Wikipedia — Aerial refueling' },
    });
    return (
      <GameShell n="09" title="Aerial Refuelling" onExit={onExit}>
        <Result id="refuel" score={results.filter((r) => r.won).length} of={LEVELS.length} reviews={reviews} onAgain={onAgain} onExit={onExit} daily={daily} note="Generic tanker and receiver. Distances and closure rates are realistic in scale; the flight model is simplified." />
      </GameShell>
    );
  }

  const closeOk = hud.close >= MIN_CLOSE_KN && hud.close <= MAX_CLOSE_KN;
  return (
    <GameShell n="09" title="Aerial Refuelling" onExit={onExit} status={`Level ${level.n} / ${LEVELS.length}`}>
      <div className="grid grid-cols-2 gap-4 border-b border-[var(--line)] pb-4 sm:grid-cols-5">
        <Gauge label="Closure" value={`${hud.close.toFixed(1)} kn`} warn={hud.close > MAX_CLOSE_KN || (!hud.connected && hud.dist < 2 && !closeOk)} />
        <Gauge label="To basket" value={hud.connected ? 'Connected' : `${hud.dist.toFixed(1)} m`} />
        <Gauge label="Off centre" value={`${hud.offset.toFixed(2)} m`} warn={!hud.connected && hud.dist < 3 && hud.offset > BASKET_R} />
        <Gauge label="Fuel" value={`${Math.round(hud.fuel * 100)}%`} />
        <Gauge label="Time" value={`${Math.ceil(hud.left)} s`} warn={hud.left < 20} />
      </div>
      <Stage
        canvas={canvas}
        w={W}
        h={H}
        className="mt-4"
        label="View from the receiver aircraft: the tanker above, its hose trailing back to a basket, and your refuelling probe at the centre of the view."
        overlay={
          phase === 'brief' ? (
            <Card kicker={`Level ${level.n} of ${LEVELS.length}`} title={level.title} action="Fly" onAction={begin}>
              <p>{level.brief}</p>
              {li === 0 && <p className="mono-sm text-steel">Arrows: move up/down/left/right · W or Shift: close (add power) · S: drop back · P pause. Aim for 1–4.5 kn of closure as you meet the basket, then ease off and hold position.</p>}
            </Card>
          ) : phase === 'paused' ? (
            <Card
              kicker="Paused"
              title="Holding position"
              action="Resume"
              onAction={() => {
                state.current.paused = false;
                setPhase('play');
              }}
            />
          ) : phase === 'end' ? (
            <Card kicker={`Level ${level.n}`} title={results.at(-1)?.won ? 'Tanks full' : 'Out of time'} action={`Level ${level.n + 1}: ${LEVELS[li + 1].title}`} onAction={next} />
          ) : null
        }
        touch={
          <div className="flex items-end justify-between gap-4">
            <DPad keys={keys} />
            <div className="grid gap-1">
              <HoldButton code="KeyW" keys={keys} label="Close ▲" />
              <HoldButton code="KeyS" keys={keys} label="Back ▼" />
            </div>
          </div>
        }
      />
      <p className="mono-sm mt-3 text-steel">Arrows fly the probe · W / S closure · P pause</p>
    </GameShell>
  );
}

function makeClouds(seed: number): Cloud[] {
  const r = mulberry32(seed ^ 0x5eed);
  return Array.from({ length: 26 }, (_, i) => ({ x: (r() - 0.5) * 120, y: (r() - 0.5) * 60, z: 10 + i * 9, r: 6 + r() * 12 }));
}

function drawRefuel(ctx: CanvasRenderingContext2D, s: Refuel, w: number, h: number, j: Juice, clouds: Cloud[]) {
  const night = s.level.night;
  ctx.save();
  j.applyShake(ctx);
  // sky
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (night) {
    g.addColorStop(0, '#04060a');
    g.addColorStop(1, '#0b1220');
  } else {
    g.addColorStop(0, '#5f86ad');
    g.addColorStop(0.65, '#a9bfd0');
    g.addColorStop(1, '#d9d4c4');
  }
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, w + 40, h + 40);

  const cx = w / 2;
  const cy = h / 2;
  const f = 560;
  // horizon tilts slightly with lateral speed (the receiver banking)
  const bank = Math.max(-0.12, Math.min(0.12, s.vx * 0.05));
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  ctx.translate(-cx, -cy);
  ctx.fillStyle = night ? '#070a10' : '#8a9a8a';
  ctx.globalAlpha = night ? 1 : 0.35;
  ctx.fillRect(-200, cy + 170 + s.y * 6, w + 400, h);
  ctx.globalAlpha = 1;

  // clouds (daylight only)
  if (!night)
    for (const c of clouds) {
      const sx = cx + ((c.x - s.x) * f) / c.z;
      const sy = cy - ((c.y - s.y) * f) / c.z;
      const r = Math.min(260, (c.r * f) / c.z);
      // far clouds are faint, and near ones fade out before they fill the view
      ctx.globalAlpha = Math.min(0.32, 22 / c.z) * Math.max(0, Math.min(1, (c.z - 10) / 30));
      ctx.fillStyle = '#f3f1ea';
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 1.8, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.globalAlpha = 1;

  // tanker: 45 m ahead of the basket, 9 m above
  const D = Math.max(0.5, s.z + 6);
  const tz = D + 42;
  const tx = cx + ((0 - s.x) * f) / tz;
  const ty = cy - ((9 - s.y) * f) / tz;
  const sc = f / tz;
  ctx.fillStyle = night ? '#0d1118' : '#4a5258';
  ctx.beginPath(); // wings
  ctx.moveTo(tx - 22 * sc, ty + 1.2 * sc);
  ctx.lineTo(tx + 22 * sc, ty + 1.2 * sc);
  ctx.lineTo(tx + 2.5 * sc, ty - 2 * sc);
  ctx.lineTo(tx - 2.5 * sc, ty - 2 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); // fuselage seen from behind
  ctx.ellipse(tx, ty, 2.6 * sc, 2.8 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(tx - 0.4 * sc, ty - 9 * sc, 0.8 * sc, 7 * sc); // fin
  ctx.fillRect(tx - 7 * sc, ty - 2.4 * sc, 14 * sc, 0.9 * sc); // tailplane
  // engines
  for (const ex of [-12, -6, 6, 12]) {
    ctx.beginPath();
    ctx.arc(tx + ex * sc, ty + 2.2 * sc, 1.1 * sc, 0, Math.PI * 2);
    ctx.fill();
  }
  if (night) {
    ctx.fillStyle = '#ff5a4f';
    ctx.fillRect(tx - 22 * sc - 2, ty + 1.2 * sc - 2, 4, 4);
    ctx.fillStyle = '#5aff8a';
    ctx.fillRect(tx + 22 * sc - 2, ty + 1.2 * sc - 2, 4, 4);
  }

  // basket
  const bxs = cx + ((s.bx - s.x) * f) / D;
  const bys = cy - ((s.by - s.y) * f) / D;
  const br = (BASKET_R * f) / D;
  // hose: from the tanker's centreline hose drum to the basket, with a lazy curve
  ctx.strokeStyle = night ? 'rgba(200,200,200,.25)' : '#2b2f33';
  ctx.lineWidth = Math.max(1.5, (0.12 * f) / D);
  ctx.beginPath();
  ctx.moveTo(tx, ty + 3 * sc);
  ctx.quadraticCurveTo((tx + bxs) / 2, bys - 40, bxs, bys - br * 0.4);
  ctx.stroke();
  if (!night) {
    // canopy of the drogue: concentric rings
    ctx.strokeStyle = '#1e2226';
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bxs, bys, br * (1 - i * 0.28), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(40,44,48,.25)';
    ctx.beginPath();
    ctx.arc(bxs, bys, br, 0, Math.PI * 2);
    ctx.fill();
  }
  // rim lights (always shown; the only cue at night)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.fillStyle = night ? '#9dffb7' : '#e9e8e0';
    ctx.beginPath();
    ctx.arc(bxs + Math.cos(a) * br, bys + Math.sin(a) * br, Math.max(1.2, br * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // probe (fixed to the receiver, so drawn without the bank)
  ctx.save();
  j.applyShake(ctx);
  ctx.strokeStyle = night ? '#3a4048' : '#3d4348';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.78, h + 10);
  ctx.quadraticCurveTo(w * 0.62, h * 0.66, cx + 6, cy + 10);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = s.connected ? C.good : '#8b8e86';
  ctx.beginPath();
  ctx.moveTo(cx + 6, cy + 10);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  // alignment reticle
  ctx.strokeStyle = night ? 'rgba(157,255,183,.5)' : 'rgba(8,11,9,.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy);
  ctx.lineTo(cx - 6, cy);
  ctx.moveTo(cx + 6, cy);
  ctx.lineTo(cx + 18, cy);
  ctx.moveTo(cx, cy - 18);
  ctx.lineTo(cx, cy - 6);
  ctx.stroke();
  ctx.restore();

  // closure tape on the left: green band = 1–4.5 kn
  const kn = s.vz * KN;
  const tapeX = 26;
  const top = 120;
  const hh = 300;
  const toY = (v: number) => top + hh - (Math.max(-2, Math.min(8, v)) + 2) * (hh / 10);
  ctx.fillStyle = 'rgba(8,11,9,.55)';
  ctx.fillRect(tapeX - 8, top - 26, 66, hh + 40);
  ctx.fillStyle = 'rgba(143,191,122,.35)';
  ctx.fillRect(tapeX, toY(MAX_CLOSE_KN), 14, toY(MIN_CLOSE_KN) - toY(MAX_CLOSE_KN));
  ctx.strokeStyle = C.paper;
  ctx.strokeRect(tapeX, top, 14, hh);
  ctx.fillStyle = kn > MAX_CLOSE_KN ? C.signal : C.paper;
  ctx.beginPath();
  ctx.moveTo(tapeX + 16, toY(kn));
  ctx.lineTo(tapeX + 26, toY(kn) - 6);
  ctx.lineTo(tapeX + 26, toY(kn) + 6);
  ctx.fill();
  ctx.font = '10px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.paper;
  ctx.fillText('CLOSURE', tapeX - 4, top - 10);
  ctx.fillText(`${kn.toFixed(1)}`, tapeX + 28, toY(kn) + 4);

  // fuel bar
  if (s.fuel > 0) {
    ctx.fillStyle = 'rgba(8,11,9,.55)';
    ctx.fillRect(w - 230, 22, 208, 26);
    ctx.fillStyle = C.amber;
    ctx.fillRect(w - 226, 26, 200 * s.fuel, 18);
    ctx.fillStyle = C.ink0;
    ctx.fillText(`FUEL ${Math.round(s.fuel * 100)}%`, w - 220, 39);
  }

  j.drawParticles(ctx);
  j.drawOverlay(ctx, w, h);
}
