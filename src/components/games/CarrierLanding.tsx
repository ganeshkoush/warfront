'use client';

/**
 * Carrier Landing — fly five approaches to a generic carrier from ¾ mile, using power for the glide
 * slope (the "meatball") and small corrections for the centreline. Graded like a landing signal
 * officer would: OK, Fair, No Grade, Bolter or Wave-off. Generic ship and aircraft.
 */
import { useRef, useState } from 'react';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { cls } from '@/lib/format';
import { useGameLoop, useKeys } from './engine/loop';
import { Juice, C } from './engine/juice';
import { Stage, Card, Gauge, HoldButton } from './engine/Stage';
import { createLanding, stepLanding, idealH, ballOf, PASSES, POINTS, WIRES, START_D, type Landing, type Grade } from './landing';

const W = 960;
const H = 540;

export default function CarrierLanding({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const [pi, setPi] = useState(0);
  const state = useRef<Landing>(createLanding(seed, 0));
  const juice = useRef(new Juice(false));
  const [hud, setHud] = useState({ d: START_D, dev: 0, y: 0, power: 0.5 });
  const [phase, setPhase] = useState<'brief' | 'play' | 'paused' | 'end' | 'done'>('brief');
  const [results, setResults] = useState<{ n: number; grade: Grade; wire: number | null; why: string }[]>([]);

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
    play('flyby');
  };

  const canvas = useGameLoop(state, {
    w: W,
    h: H,
    update: (s, dt) => {
      const k = keys.current;
      const thr = (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0) - (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0);
      const steer = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
      stepLanding(s, dt, thr, steer);
      const j = juice.current;
      for (const e of s.log) {
        if (e === 'trap') {
          j.shake(9, 0.45);
          j.burst(W / 2, H * 0.78, 18, C.sand, 160, 0.6, 2.4, 140);
          play('thud');
          j.pop(W / 2, H / 2 - 40, `${s.wire}-WIRE · ${s.grade}`, s.grade === 'OK' ? C.good : C.amber);
        } else if (e === 'bolter') {
          j.pop(W / 2, H / 2 - 40, 'BOLTER — power up, go around', C.amber);
          play('whoosh');
        } else if (e === 'waveoff') {
          j.flash(C.signal, 0.4);
          j.pop(W / 2, H / 2 - 40, 'WAVE OFF — go around', C.signal);
          play('alarm');
        } else if (e === 'low') play('blip');
      }
      s.log.length = 0;
      j.update(dt);
      if (s.over) queueMicrotask(() => endPass(s));
    },
    draw: (ctx, s, w, h) => drawLanding(ctx, s, w, h, juice.current),
    onHud: (s) => setHud({ d: s.d, dev: s.h - idealH(s.d), y: s.y, power: s.power }),
  });

  const endPass = (s: Landing) => {
    setResults((r) => (r.some((x) => x.n === s.pass.n) ? r : [...r, { n: s.pass.n, grade: s.grade!, wire: s.wire, why: s.why }]));
    setPhase(pi + 1 >= PASSES.length ? 'done' : 'end');
  };
  const next = () => {
    const i = pi + 1;
    setPi(i);
    state.current = createLanding(seed, i);
    setPhase('brief');
  };

  const pass = PASSES[pi];
  if (phase === 'done') {
    const pts = results.reduce((a, r) => a + POINTS[r.grade], 0);
    const reviews: Review[] = results.map((r) => ({ label: `Pass ${r.n} · ${PASSES[r.n - 1].title} — ${r.grade}${r.wire ? ` (${r.wire}-wire)` : ''}`, ok: r.grade === 'OK' || r.grade === 'Fair', explain: r.why }));
    reviews.push({
      label: 'The meatball and the LSO',
      ok: true,
      explain: 'The optical landing system shows a horizontal row of green datum lights and a vertical column of lights: the lit "ball" sits above the datum when high, below it when low, and turns red when dangerously low. Landing signal officers on deck watch every pass, can order a mandatory wave-off, and grade each landing.',
      link: { href: 'https://en.wikipedia.org/wiki/Optical_landing_system', label: 'Wikipedia — Optical landing system' },
    });
    return (
      <GameShell n="10" title="Carrier Landing" onExit={onExit}>
        <Result id="landing" score={Math.round(pts * 2) / 2} of={PASSES.length * 4} reviews={reviews} onAgain={onAgain} onExit={onExit} daily={daily} note="Points per pass as on an LSO grade sheet: OK 4 · Fair 3 · Bolter 2.5 · No Grade 2 · Wave-off 1. Generic ship, aircraft and glide slope." />
      </GameShell>
    );
  }

  return (
    <GameShell n="10" title="Carrier Landing" onExit={onExit} status={`Pass ${pass.n} / ${PASSES.length}`}>
      <div className="grid grid-cols-2 gap-4 border-b border-[var(--line)] pb-4 sm:grid-cols-4">
        <Gauge label="To the ramp" value={hud.d > 0 ? `${Math.round(hud.d)} m` : 'Over deck'} />
        <Gauge label="Glide slope" value={Math.abs(hud.dev) < 0.8 ? 'On' : hud.dev > 0 ? `High ${hud.dev.toFixed(1)} m` : `Low ${(-hud.dev).toFixed(1)} m`} warn={hud.dev < -2.2} />
        <Gauge label="Lineup" value={Math.abs(hud.y) < 1.5 ? 'Centred' : `${Math.abs(hud.y).toFixed(1)} m ${hud.y > 0 ? 'right' : 'left'}`} warn={Math.abs(hud.y) > 6} />
        <Gauge label="Power" value={`${Math.round(hud.power * 100)}%`} />
      </div>
      <Stage
        canvas={canvas}
        w={W}
        h={H}
        className="mt-4"
        label="Approach view of an aircraft carrier's flight deck, with the optical landing system's ball and datum lights on the left and a side profile of the glide slope at the bottom right."
        overlay={
          phase === 'brief' ? (
            <Card kicker={`Pass ${pass.n} of ${PASSES.length}`} title={pass.title} action="Call the ball" onAction={begin}>
              <p>{pass.brief}</p>
              {pi === 0 && <p className="mono-sm text-steel">Up / W: more power (shallower) · Down / S: less power (steeper) · Left / Right: lineup · P pause. Aim for the 3-wire.</p>}
            </Card>
          ) : phase === 'paused' ? (
            <Card
              kicker="Paused"
              title="Holding"
              action="Resume"
              onAction={() => {
                state.current.paused = false;
                setPhase('play');
              }}
            />
          ) : phase === 'end' ? (
            <Card kicker={`Pass ${pass.n}`} title={results.at(-1)?.grade ?? ''} action={`Pass ${pass.n + 1}: ${PASSES[pi + 1].title}`} onAction={next}>
              <p>{results.at(-1)?.why}</p>
            </Card>
          ) : null
        }
        touch={
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-1">
              <HoldButton code="ArrowLeft" keys={keys} label="◀" />
              <HoldButton code="ArrowRight" keys={keys} label="▶" />
            </div>
            <div className="flex gap-1">
              <HoldButton code="ArrowDown" keys={keys} label="Power −" />
              <HoldButton code="ArrowUp" keys={keys} label="Power +" />
            </div>
          </div>
        }
      />
      <p className={cls('mono-sm mt-3 text-steel')}>Up/Down power · Left/Right lineup · P pause · target: 3-wire</p>
    </GameShell>
  );
}

function drawLanding(ctx: CanvasRenderingContext2D, s: Landing, w: number, h: number, j: Juice) {
  const { night, dusk } = s.pass;
  ctx.save();
  j.applyShake(ctx);
  const horizon = h * 0.34;
  // sky and sea
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, night ? '#03050a' : dusk ? '#2a2a44' : '#7d9fbe');
  sky.addColorStop(1, night ? '#0a0f18' : dusk ? '#b46a4c' : '#c9d6dc');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, w + 40, horizon + 20);
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, night ? '#05080d' : dusk ? '#2b3140' : '#4f6e80');
  sea.addColorStop(1, night ? '#020305' : dusk ? '#12161f' : '#20333f');
  ctx.fillStyle = sea;
  ctx.fillRect(-20, horizon, w + 40, h);

  // camera: lateral y, height = hook height + 4 m eye offset, distance d to the ramp
  const f = 700;
  const cx = w / 2;
  const eye = s.h + 4 - s.heaveNow; // relative to the moving deck
  const proj = (u: number, x: number) => {
    const Z = Math.max(1, s.d + x);
    return [cx + ((u - s.y) * f) / Z, horizon + (eye * f) / Z] as const;
  };
  const deckLen = 260;
  const half = 14;
  // hull under the ramp
  if (s.d > -20) {
    const [lx, ly] = proj(-half - 6, 0);
    const [rx] = proj(half + 6, 0);
    const drop = (18 * f) / Math.max(1, s.d);
    ctx.fillStyle = night ? '#07090c' : '#3b4247';
    ctx.fillRect(lx, ly, rx - lx, Math.min(h, drop));
  }
  // deck
  const corners = [proj(-half, 0), proj(half, 0), proj(half, deckLen), proj(-half, deckLen)];
  ctx.fillStyle = night ? '#0b0e12' : '#4b5157';
  ctx.beginPath();
  corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  // centreline and edge lights / markings
  ctx.strokeStyle = night ? 'rgba(255,255,255,.0)' : 'rgba(233,232,224,.85)';
  ctx.lineWidth = 2;
  for (let x = 6; x < deckLen; x += 18) {
    const [ax, ay] = proj(0, x);
    const [bx, by] = proj(0, x + 9);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.fillStyle = night ? '#f7e7a1' : 'rgba(233,232,224,.6)';
  for (let x = 0; x <= deckLen; x += 14)
    for (const u of [-half, half]) {
      const [px, py] = proj(u, x);
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
  if (night)
    for (let x = 0; x < deckLen; x += 9) {
      const [px, py] = proj(0, x);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
  // arresting wires
  ctx.strokeStyle = night ? 'rgba(200,200,200,.35)' : '#1b1e21';
  ctx.lineWidth = 2;
  WIRES.forEach((x) => {
    const [ax, ay] = proj(-half + 3, x);
    const [bx, by] = proj(half - 3, x);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  });
  // island
  const [ix, iy] = proj(half + 4, 150);
  const isc = f / Math.max(1, s.d + 150);
  ctx.fillStyle = night ? '#05070a' : '#3b4247';
  ctx.fillRect(ix, iy - 22 * isc, 10 * isc, 22 * isc);

  ctx.restore();

  // ── optical landing system (left) ──
  const lx = 70;
  const ly = h / 2 - 20;
  const dev = s.h - idealH(s.d);
  const ball = ballOf(dev);
  ctx.fillStyle = 'rgba(8,11,9,.7)';
  ctx.fillRect(lx - 46, ly - 112, 92, 224);
  ctx.fillStyle = C.good;
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) ctx.fillRect(lx + side * (16 + i * 7) - 2.5, ly - 2.5, 5, 5);
  if (s.waveoff && Math.floor(s.t * 6) % 2 === 0) {
    ctx.fillStyle = C.signal;
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) ctx.fillRect(lx + side * 30 - 4, ly - 70 + i * 60, 8, 8);
  } else if (s.d > -10) {
    const red = dev < -2.2;
    ctx.fillStyle = red ? '#ff4b3e' : '#ffb347';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(lx, ly - ball * 90, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.font = '10px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = C.paper;
  ctx.fillText('THE BALL', lx, ly + 128);

  // ── side profile (bottom right) ──
  const px0 = w - 300;
  const py0 = h - 120;
  ctx.fillStyle = 'rgba(8,11,9,.7)';
  ctx.fillRect(px0 - 10, py0 - 70, 300, 110);
  const sx = (d: number) => px0 + 260 - (d / START_D) * 240;
  const sy = (hh: number) => py0 + 20 - hh * 0.75;
  ctx.strokeStyle = 'rgba(143,191,122,.7)';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(sx(START_D), sy(idealH(START_D)));
  ctx.lineTo(sx(-WIRES[2]), sy(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = C.paper;
  ctx.beginPath();
  ctx.moveTo(sx(0), sy(0));
  ctx.lineTo(sx(-90), sy(0));
  ctx.stroke();
  ctx.fillStyle = C.amber;
  ctx.beginPath();
  ctx.arc(sx(Math.max(-90, s.d)), sy(Math.max(0, s.h)), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.paper;
  ctx.textAlign = 'left';
  ctx.fillText('PROFILE · glide slope', px0, py0 - 54);

  j.drawParticles(ctx);
  j.drawOverlay(ctx, w, h);
}
