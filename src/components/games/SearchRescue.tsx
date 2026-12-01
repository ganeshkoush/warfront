'use client';

/**
 * Search and Rescue — fly a rescue helicopter over open sea, search around a drifting datum, spot
 * survivors, and hold a steady hover over each one while the winch brings them up. Three sorties:
 * day, fog and night (thermal camera). Generic helicopter; search practice simplified.
 */
import { useRef, useState } from 'react';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { useGameLoop, useKeys, keyAxes } from './engine/loop';
import { Juice, C } from './engine/juice';
import { Stage, Card, Gauge, DPad } from './engine/Stage';
import { createSar, stepSar, coverage, SORTIES, WORLD, CELL, COLS, ROWS, HOVER_R, type Sar } from './sar';

const W = 960;
const H = 540;

export default function SearchRescue({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const [si, setSi] = useState(0);
  const state = useRef<Sar>(createSar(seed, 0));
  const juice = useRef(new Juice(false));
  const [hud, setHud] = useState({ fuel: SORTIES[0].fuel, rescued: 0, spotted: 0, cov: 0, winch: 0 });
  const [phase, setPhase] = useState<'brief' | 'play' | 'paused' | 'end' | 'done'>('brief');
  const [results, setResults] = useState<{ n: number; rescued: number; of: number; cov: number; fuel: number }[]>([]);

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
    play('rumble');
  };

  const canvas = useGameLoop(state, {
    w: W,
    h: H,
    update: (s, dt) => {
      const a = keyAxes(keys.current);
      stepSar(s, dt, a.x, a.y);
      const j = juice.current;
      for (const e of s.log) {
        if (e === 'spot') {
          play('blip');
          j.pop(W / 2, H / 2 - 50, 'Survivor spotted', C.amber);
        } else if (e === 'winch') play('latch');
        else if (e === 'rescued') {
          play('correct');
          j.burst(W / 2, H / 2, 16, C.good, 90);
          j.pop(W / 2, H / 2 - 50, 'Survivor aboard', C.good);
        } else if (e === 'lowfuel') {
          play('alarm');
          j.pop(W / 2, H / 2 - 50, 'Fuel low — bingo soon', C.signal);
        }
      }
      s.log.length = 0;
      // rotor wash spray when low over a survivor
      if (s.survivors.some((v) => v.winch > 0 && !v.rescued) && s.rand() < 0.6) j.puff(W / 2 + (s.rand() - 0.5) * 60, H / 2 + (s.rand() - 0.5) * 60, (s.rand() - 0.5) * 60, (s.rand() - 0.5) * 60, 'rgba(233,232,224,.5)', 0.6, 2);
      j.update(dt);
      if (s.over) queueMicrotask(() => endSortie(s));
    },
    draw: (ctx, s, w, h) => drawSar(ctx, s, w, h, juice.current),
    onHud: (s) =>
      setHud({
        fuel: s.fuel,
        rescued: s.survivors.filter((v) => v.rescued).length,
        spotted: s.survivors.filter((v) => v.spotted && !v.rescued).length,
        cov: coverage(s),
        winch: Math.max(0, ...s.survivors.filter((v) => !v.rescued).map((v) => v.winch)),
      }),
  });

  const endSortie = (s: Sar) => {
    setResults((r) => (r.some((x) => x.n === s.sortie.n) ? r : [...r, { n: s.sortie.n, rescued: s.survivors.filter((v) => v.rescued).length, of: s.survivors.length, cov: coverage(s), fuel: s.fuel }]));
    setPhase(si + 1 >= SORTIES.length ? 'done' : 'end');
  };
  const next = () => {
    const i = si + 1;
    setSi(i);
    state.current = createSar(seed, i);
    setPhase('brief');
  };

  const sortie = SORTIES[si];
  const total = SORTIES.reduce((a, s) => a + s.survivors, 0);
  if (phase === 'done') {
    const reviews: Review[] = results.map((r) => ({
      label: `Sortie ${r.n} · ${SORTIES[r.n - 1].title} — ${r.rescued} of ${r.of} rescued`,
      ok: r.rescued === r.of,
      explain: `You covered ${Math.round(r.cov * 100)}% of the sea area${r.fuel > 0 ? ` and returned with ${Math.round(r.fuel)} s of fuel` : ' and ran out of fuel on scene'}. ${SORTIES[r.n - 1].brief}`,
    }));
    reviews.push({
      label: 'How real searches are planned',
      ok: true,
      explain: 'Searches start from a datum — the best estimate of where people are — corrected for wind and current, which keep moving it. Searchers fly systematic patterns (for example an expanding square around a precise datum) with track spacing chosen for the visibility, so nothing is missed. The international procedures are set out in the IAMSAR Manual, published jointly by ICAO and IMO.',
      link: { href: 'https://en.wikipedia.org/wiki/International_Aeronautical_and_Maritime_Search_and_Rescue_Manual', label: 'Wikipedia — IAMSAR Manual' },
    });
    return (
      <GameShell n="12" title="Search and Rescue" onExit={onExit}>
        <Result id="sar" score={results.reduce((a, r) => a + r.rescued, 0)} of={total} reviews={reviews} onAgain={onAgain} onExit={onExit} daily={daily} note="Generic helicopter and sea state; distances and timings are compressed for play." />
      </GameShell>
    );
  }

  return (
    <GameShell n="12" title="Search and Rescue" onExit={onExit} status={`Sortie ${sortie.n} / ${SORTIES.length}`}>
      <div className="grid grid-cols-2 gap-4 border-b border-[var(--line)] pb-4 sm:grid-cols-5">
        <Gauge label="Fuel" value={`${Math.ceil(hud.fuel)} s`} warn={hud.fuel < 25} />
        <Gauge label="Rescued" value={`${hud.rescued} / ${sortie.survivors}`} />
        <Gauge label="Spotted, waiting" value={hud.spotted} />
        <Gauge label="Area searched" value={`${Math.round(hud.cov * 100)}%`} />
        <Gauge label="Winch" value={hud.winch > 0 ? `${Math.round(hud.winch * 100)}%` : '—'} />
      </div>
      <Stage
        canvas={canvas}
        w={W}
        h={H}
        className="mt-4"
        label="Top-down view of the sea with the rescue helicopter at the centre, its search trail, the drifting datum and any survivors spotted."
        overlay={
          phase === 'brief' ? (
            <Card kicker={`Sortie ${sortie.n} of ${SORTIES.length}`} title={sortie.title} action="Launch" onAction={begin}>
              <p>{sortie.brief}</p>
              {si === 0 && <p className="mono-sm text-steel">Arrows / WASD fly the helicopter. To winch, hover inside the ring over a survivor and slow right down. The red cross is the datum; the arrow shows the current. P pause.</p>}
            </Card>
          ) : phase === 'paused' ? (
            <Card
              kicker="Paused"
              title="Holding hover"
              action="Resume"
              onAction={() => {
                state.current.paused = false;
                setPhase('play');
              }}
            />
          ) : phase === 'end' ? (
            <Card kicker={`Sortie ${sortie.n}`} title={`${results.at(-1)?.rescued} of ${results.at(-1)?.of} rescued`} action={`Sortie ${sortie.n + 1}: ${SORTIES[si + 1].title}`} onAction={next} />
          ) : null
        }
        touch={<DPad keys={keys} />}
      />
      <p className="mono-sm mt-3 text-steel">Arrows / WASD fly · hover slowly inside the ring to winch · P pause</p>
    </GameShell>
  );
}

function drawSar(ctx: CanvasRenderingContext2D, s: Sar, w: number, h: number, j: Juice) {
  const { night, vis } = s.sortie;
  const fog = s.sortie.n === 2;
  // camera follows the helicopter
  const camX = Math.max(w / 2, Math.min(WORLD.w - w / 2, s.x));
  const camY = Math.max(h / 2, Math.min(WORLD.h - h / 2, s.y));
  const ox = w / 2 - camX;
  const oy = h / 2 - camY;
  ctx.save();
  j.applyShake(ctx);
  ctx.fillStyle = night ? '#03070b' : '#1d3a4a';
  ctx.fillRect(-20, -20, w + 40, h + 40);
  ctx.translate(ox, oy);

  // swell lines
  ctx.strokeStyle = night ? 'rgba(80,120,150,.08)' : 'rgba(233,232,224,.07)';
  ctx.lineWidth = 1;
  for (let y = Math.floor((camY - h / 2) / 26) * 26; y < camY + h / 2 + 26; y += 26) {
    ctx.beginPath();
    for (let x = camX - w / 2 - 20; x < camX + w / 2 + 20; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.02 + s.t * 1.2 + y) * 4);
    ctx.stroke();
  }

  // searched area
  ctx.fillStyle = night ? 'rgba(157,255,183,.05)' : 'rgba(233,232,224,.06)';
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (s.seen[r * COLS + c]) {
        const x = c * CELL;
        const y = r * CELL;
        if (x + CELL < camX - w / 2 || x > camX + w / 2 || y + CELL < camY - h / 2 || y > camY + h / 2) continue;
        ctx.fillRect(x, y, CELL - 1, CELL - 1);
      }

  // datum and current
  ctx.strokeStyle = C.signal;
  ctx.lineWidth = 2;
  const { x: dx, y: dy } = s.datum;
  ctx.beginPath();
  ctx.moveTo(dx - 10, dy - 10);
  ctx.lineTo(dx + 10, dy + 10);
  ctx.moveTo(dx + 10, dy - 10);
  ctx.lineTo(dx - 10, dy + 10);
  ctx.stroke();
  ctx.font = '11px ui-monospace, Menlo, monospace';
  ctx.fillStyle = C.signal;
  ctx.textAlign = 'center';
  ctx.fillText('DATUM', dx, dy - 16);
  ctx.strokeStyle = 'rgba(233,232,224,.4)';
  const cl = Math.hypot(s.current.x, s.current.y);
  ctx.beginPath();
  ctx.moveTo(dx, dy + 24);
  ctx.lineTo(dx + (s.current.x / cl) * 40, dy + 24 + (s.current.y / cl) * 40);
  ctx.stroke();

  // rescue ship at the start
  ctx.fillStyle = night ? '#1b2630' : '#c9c0a9';
  ctx.fillRect(110, WORLD.h / 2 - 8, 70, 16);
  ctx.fillStyle = C.steel;
  ctx.fillText('SHIP', 145, WORLD.h / 2 + 26);

  // survivors (only drawn once spotted, or when inside the visual range)
  for (const v of s.survivors) {
    if (v.rescued) continue;
    const inRange = Math.hypot(v.x - s.x, v.y - s.y) < vis;
    if (!v.spotted && !inRange) continue;
    ctx.fillStyle = night ? '#ffcf7a' : '#ff7a2f';
    ctx.beginPath();
    ctx.arc(v.x, v.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(233,232,224,.5)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(v.x, v.y, HOVER_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (v.winch > 0) {
      ctx.strokeStyle = C.good;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(v.x, v.y, HOVER_R + 5, -Math.PI / 2, -Math.PI / 2 + v.winch * Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(233,232,224,.8)';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(v.x + (s.x - v.x) * v.winch, v.y + (s.y - v.y) * v.winch);
      ctx.stroke();
    }
  }
  ctx.restore();

  // visibility: fog / night mask around the helicopter
  const hx = s.x + ox;
  const hy = s.y + oy;
  if (fog || night) {
    const g = ctx.createRadialGradient(hx, hy, vis * 0.6, hx, hy, vis * 1.6);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, night ? 'rgba(1,3,6,.92)' : 'rgba(170,180,182,.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.strokeStyle = night ? 'rgba(157,255,183,.35)' : 'rgba(233,232,224,.25)';
  ctx.setLineDash([2, 6]);
  ctx.beginPath();
  ctx.arc(hx, hy, vis, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // helicopter (top-down): fuselage, tail, spinning rotor disc
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(s.heading);
  ctx.fillStyle = night ? '#9aa3ad' : '#e9e8e0';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-30, -1.5, 20, 3);
  ctx.fillRect(-32, -6, 3, 12);
  ctx.strokeStyle = 'rgba(233,232,224,.35)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(s.t * 30);
  ctx.strokeStyle = 'rgba(233,232,224,.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 22);
  ctx.stroke();
  ctx.restore();

  // minimap
  const mw = 160;
  const mh = (mw * WORLD.h) / WORLD.w;
  const mx = w - mw - 14;
  const my = 14;
  ctx.fillStyle = 'rgba(8,11,9,.7)';
  ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
  ctx.fillStyle = 'rgba(233,232,224,.18)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (s.seen[r * COLS + c]) ctx.fillRect(mx + (c * CELL * mw) / WORLD.w, my + (r * CELL * mh) / WORLD.h, Math.ceil((CELL * mw) / WORLD.w), Math.ceil((CELL * mh) / WORLD.h));
  ctx.fillStyle = C.signal;
  ctx.fillRect(mx + (s.datum.x * mw) / WORLD.w - 2, my + (s.datum.y * mh) / WORLD.h - 2, 4, 4);
  for (const v of s.survivors)
    if (v.spotted && !v.rescued) {
      ctx.fillStyle = '#ff7a2f';
      ctx.fillRect(mx + (v.x * mw) / WORLD.w - 1.5, my + (v.y * mh) / WORLD.h - 1.5, 3, 3);
    }
  ctx.fillStyle = C.paper;
  ctx.fillRect(mx + (s.x * mw) / WORLD.w - 2, my + (s.y * mh) / WORLD.h - 2, 4, 4);

  j.drawParticles(ctx);
  j.drawOverlay(ctx, w, h);
}
