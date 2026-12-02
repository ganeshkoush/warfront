'use client';

/**
 * Sonar Watch — stand a passive-sonar watch. Contacts appear on a scrolling bearing–time waterfall;
 * select one, study its frequency lines (and listen, if sound is on), then classify it before it
 * fades. Teaches how passive sonar operators tell ships, whales, weather and quiet boats apart.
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
import { createSonar, stepSonar, classify, live, bearingAt, levelAt, KINDS, LABEL, CLUE, WATCH, type Sonar, type Kind, type Contact } from './sonar';

const W = 960;
const H = 540;
const WF = { x: 24, y: 44, w: 600, h: 456 };
const SP = { x: 656, y: 44, w: 280, h: 456 };
const SOUND: Record<Kind, Parameters<ReturnType<typeof useExperience>['play']>[0]> = {
  whale: 'snd-whale',
  merchant: 'snd-merchant',
  trawler: 'snd-trawler',
  rain: 'snd-rain',
  quiet: 'snd-quiet',
};

export default function SonarWatch({ seed, daily, onExit, onAgain }: GameProps) {
  const { play, settings } = useExperience();
  const state = useRef<Sonar>(createSonar(seed));
  const juice = useRef(new Juice(false));
  const wf = useRef<{ c: HTMLCanvasElement; rows: number } | null>(null);
  const [hud, setHud] = useState({ done: 0, correct: 0, live: 0, selected: null as null | { id: number; age: number } });
  const [phase, setPhase] = useState<'brief' | 'play' | 'paused' | 'done'>('brief');
  const [final, setFinal] = useState<Contact[]>([]);

  const begin = () => {
    juice.current.calm = motionLevel() !== 'full';
    state.current.paused = false;
    setPhase('play');
    play('ping');
  };
  const answer = (k: Kind) => {
    const s = state.current;
    if (s.paused || s.over) return;
    const c = classify(s, k);
    if (!c) play('wrong');
  };
  const listen = () => {
    const s = state.current;
    const c = s.contacts.find((x) => x.id === s.selected);
    if (c) play(SOUND[c.kind]);
  };
  const cycle = () => {
    const s = state.current;
    const l = live(s);
    if (!l.length) return;
    const i = l.findIndex((c) => c.id === s.selected);
    s.selected = l[(i + 1) % l.length].id;
    play('tick');
  };

  useKeys((code) => {
    if (code === 'KeyP' || code === 'Escape') {
      if (phase === 'play') {
        state.current.paused = true;
        setPhase('paused');
      } else if (phase === 'paused') {
        state.current.paused = false;
        setPhase('play');
      }
      return;
    }
    if (phase !== 'play') return;
    const n = Number(code.replace(/^(Digit|Numpad)/, ''));
    if (n >= 1 && n <= 5) answer(KINDS[n - 1]);
    else if (code === 'Tab' || code === 'KeyQ') cycle();
    else if (code === 'KeyL' || code === 'Space') listen();
  });

  const canvas = useGameLoop(state, {
    w: W,
    h: H,
    update: (s, dt) => {
      stepSonar(s, dt);
      const j = juice.current;
      for (const e of s.log) {
        const x = WF.x + (bearingAt(e.c, s.t) / 360) * WF.w;
        if (e.kind === 'new') play('ping');
        else if (e.kind === 'correct') {
          play('correct');
          j.pop(x, WF.y + 40, `✓ ${LABEL[e.c.kind]}`, C.good);
          j.burst(x, WF.y + 20, 10, C.good, 70);
        } else if (e.kind === 'wrong') {
          play('wrong');
          j.pop(x, WF.y + 40, `✕ it was: ${LABEL[e.c.kind]}`, C.signal);
        } else {
          play('wrong');
          j.pop(x, WF.y + 40, `Faded: ${LABEL[e.c.kind]}`, C.amber);
        }
      }
      s.log.length = 0;
      j.update(dt);
      if (s.over)
        queueMicrotask(() => {
          setFinal(s.contacts.map((c) => ({ ...c })));
          setPhase('done');
        });
    },
    draw: (ctx, s, w, h) => {
      if (!wf.current) {
        const c = document.createElement('canvas');
        c.width = WF.w;
        c.height = WF.h;
        wf.current = { c, rows: 0 };
        // start with a screen full of sea noise rather than black
        const g = c.getContext('2d')!;
        const img = g.createImageData(WF.w, WF.h);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = 0.13 + s.rand() * 0.16;
          img.data[i] = 40 + v * 120;
          img.data[i + 1] = 60 + v * 195;
          img.data[i + 2] = 50 + v * 110;
          img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      }
      drawSonar(ctx, s, w, h, juice.current, wf.current);
    },
    onHud: (s) => {
      const sel = s.contacts.find((c) => c.id === s.selected);
      setHud({ done: s.contacts.filter((c) => c.answered || c.missed).length, correct: s.contacts.filter((c) => c.answered === c.kind).length, live: live(s).length, selected: sel ? { id: sel.id, age: s.t - sel.start } : null });
    },
  });

  const onPointer = (type: 'down' | 'move' | 'up', x: number, y: number) => {
    if (type !== 'down' || phase !== 'play') return;
    if (x < WF.x || x > WF.x + WF.w || y < WF.y || y > WF.y + WF.h) return;
    const s = state.current;
    const b = ((x - WF.x) / WF.w) * 360;
    const near = live(s).sort((a, c) => Math.abs(bearingAt(a, s.t) - b) - Math.abs(bearingAt(c, s.t) - b))[0];
    if (near && Math.abs(bearingAt(near, s.t) - b) < 20) {
      s.selected = near.id;
      play('tick');
    }
  };

  if (phase === 'done') {
    const reviews: Review[] = final.map((c: Contact) => ({
      label: `Contact S${c.id} — ${LABEL[c.kind]}${c.missed ? ' (faded before you classified it)' : c.answered === c.kind ? '' : ` (you said: ${LABEL[c.answered!]})`}`,
      ok: c.answered === c.kind,
      explain: CLUE[c.kind],
    }));
    reviews.push({
      label: 'Passive sonar',
      ok: true,
      explain: 'Passive sonar makes no sound of its own — it only listens, so it never gives the listener away. The trade-off is that it hears direction but not range directly; operators build a picture over time from how bearings change and what frequencies each source makes.',
      link: { href: 'https://en.wikipedia.org/wiki/Sonar#Passive_sonar', label: 'Wikipedia — Sonar: passive sonar' },
    });
    return (
      <GameShell n="11" title="Sonar Watch" onExit={onExit}>
        <Result id="sonar" score={final.filter((c) => c.answered === c.kind).length} of={WATCH} reviews={reviews} onAgain={onAgain} onExit={onExit} daily={daily} note="Signatures are generic teaching models, not recordings or data for real vessels." />
      </GameShell>
    );
  }

  return (
    <GameShell n="11" title="Sonar Watch" onExit={onExit} status={`${hud.done} / ${WATCH} contacts`}>
      <div className="grid grid-cols-3 gap-4 border-b border-[var(--line)] pb-4">
        <Gauge label="Classified correctly" value={hud.correct} />
        <Gauge label="Contacts held" value={hud.live} />
        <Gauge label="Selected" value={hud.selected ? `S${hud.selected.id} · ${Math.max(0, Math.ceil(26 - hud.selected.age))} s` : '—'} warn={!!hud.selected && hud.selected.age > 20} />
      </div>
      <Stage
        canvas={canvas}
        w={W}
        h={H}
        className="mt-4"
        onPointer={onPointer}
        label="Passive sonar displays: a bearing–time waterfall on the left with contact traces, and the frequency lines of the selected contact on the right."
        overlay={
          phase === 'brief' ? (
            <Card kicker="Watch brief" title="Listen, don’t ping" action="Take the watch" onAction={begin}>
              <p>Eight contacts will appear on the waterfall over the next few minutes. Select one (click its trace or press Tab), read its frequency lines on the right, then classify it before it fades.</p>
              <p className="mono-sm text-steel">1 Merchant · 2 Trawler · 3 Whale · 4 Quiet submarine · 5 Rain · L listen{settings.gameSound ? '' : ' (game sound is off: switch it on with the speaker button to hear contacts)'} · P pause</p>
            </Card>
          ) : phase === 'paused' ? (
            <Card
              kicker="Paused"
              title="Watch on hold"
              action="Resume"
              onAction={() => {
                state.current.paused = false;
                setPhase('play');
              }}
            />
          ) : null
        }
      />
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Classify the selected contact">
        {KINDS.map((k, i) => (
          <button key={k} type="button" disabled={phase !== 'play' || !hud.selected} onClick={() => answer(k)} className={cls('mono-sm h-11 border border-[var(--line)] bg-ink-1 px-3 text-paper hover:border-paper disabled:opacity-40')}>
            {i + 1} · {LABEL[k]}
          </button>
        ))}
        <button type="button" onClick={listen} disabled={phase !== 'play' || !hud.selected || !settings.gameSound} className="mono-sm h-11 border border-[var(--line)] px-3 text-sand hover:text-paper disabled:opacity-40">
          L · Listen
        </button>
        <button type="button" onClick={cycle} disabled={phase !== 'play'} className="mono-sm h-11 px-3 text-sand hover:text-paper disabled:opacity-40">
          Tab · Next contact
        </button>
      </div>
    </GameShell>
  );
}

const ROWS_PER_S = 20;

function drawSonar(ctx: CanvasRenderingContext2D, s: Sonar, w: number, h: number, j: Juice, buf: { c: HTMLCanvasElement; rows: number }) {
  const wf = buf.c;
  // advance the waterfall at a fixed 20 rows per second of game time (independent of frame rate)
  const g = wf.getContext('2d')!;
  const due = Math.min(40, Math.floor(s.t * ROWS_PER_S) - buf.rows);
  for (let n = 0; n < due; n++) {
    buf.rows++;
    g.drawImage(wf, 0, 1);
    const row = g.createImageData(WF.w, 1);
    const live = s.contacts.filter((c) => levelAt(c, s.t) > 0);
    for (let x = 0; x < WF.w; x++) {
      const b = (x / WF.w) * 360;
      let v = 0.13 + s.rand() * 0.16; // ambient sea noise
      for (const c of live) {
        const L = levelAt(c, s.t);
        const cb = bearingAt(c, s.t);
        const d = Math.abs(((b - cb + 540) % 360) - 180);
        const spread = c.kind === 'rain' ? 34 : 2.2;
        v += L * Math.exp(-(d * d) / (2 * spread * spread)) * (c.kind === 'rain' ? 0.55 + s.rand() * 0.35 : 0.9 + s.rand() * 0.25);
      }
      v = Math.min(1, v);
      const i = x * 4;
      row.data[i] = 40 + v * 120;
      row.data[i + 1] = 60 + v * 195;
      row.data[i + 2] = 50 + v * 110;
      row.data[i + 3] = 255;
    }
    g.putImageData(row, 0, 0);
  }

  ctx.fillStyle = C.ink0;
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(wf, WF.x, WF.y);
  ctx.strokeStyle = C.line;
  ctx.strokeRect(WF.x, WF.y, WF.w, WF.h);
  ctx.font = '10px ui-monospace, Menlo, monospace';
  ctx.fillStyle = C.steel;
  ctx.textAlign = 'center';
  for (let b = 0; b <= 360; b += 45) ctx.fillText(String(b).padStart(3, '0'), WF.x + (b / 360) * WF.w, WF.y - 8);
  ctx.textAlign = 'left';
  ctx.fillText('BEARING °  ·  time runs downward', WF.x, h - 18);

  // contact markers on the top edge
  for (const c of live(s)) {
    const x = WF.x + (bearingAt(c, s.t) / 360) * WF.w;
    const sel = c.id === s.selected;
    ctx.strokeStyle = sel ? C.paper : 'rgba(233,232,224,.45)';
    ctx.lineWidth = sel ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x - 7, WF.y + 2);
    ctx.lineTo(x, WF.y + 12);
    ctx.lineTo(x + 7, WF.y + 2);
    ctx.stroke();
    ctx.fillStyle = sel ? C.paper : C.steel;
    ctx.textAlign = 'center';
    ctx.fillText(`S${c.id}`, x, WF.y + 26);
    // time-left bar
    const left = 1 - (s.t - c.start) / c.life;
    ctx.fillStyle = left < 0.25 ? C.signal : C.amber;
    ctx.fillRect(x - 12, WF.y + 31, 24 * Math.max(0, left), 2);
  }

  // frequency panel for the selected contact
  ctx.fillStyle = '#0d120f';
  ctx.fillRect(SP.x, SP.y, SP.w, SP.h);
  ctx.strokeStyle = C.line;
  ctx.strokeRect(SP.x, SP.y, SP.w, SP.h);
  ctx.fillStyle = C.paper;
  ctx.textAlign = 'left';
  const sel = s.contacts.find((c) => c.id === s.selected);
  ctx.fillText(sel ? `FREQUENCY LINES · S${sel.id}` : 'FREQUENCY LINES · no contact selected', SP.x + 10, SP.y - 8);
  const fx = (f: number) => SP.x + 10 + (f / 240) * (SP.w - 20);
  ctx.fillStyle = C.steel;
  for (const f of [0, 60, 120, 180, 240]) {
    ctx.fillText(`${f}`, fx(f) - 6, SP.y + SP.h + 14);
    ctx.fillStyle = 'rgba(233,232,224,.06)';
    ctx.fillRect(fx(f), SP.y, 1, SP.h);
    ctx.fillStyle = C.steel;
  }
  ctx.fillText('Hz', SP.x + SP.w - 16, SP.y + SP.h - 6);
  if (sel) {
    const L = Math.max(0.15, levelAt(sel, s.t) / sel.strength);
    // noise floor (rain lifts the high end)
    ctx.strokeStyle = 'rgba(143,191,122,.55)';
    ctx.beginPath();
    for (let f = 0; f <= 240; f += 2) {
      let v = 0.1 + s.rand() * 0.08;
      if (sel.kind === 'rain') v += (f / 240) * 0.5 * L;
      for (const t of sel.tones) {
        const tf = t.sweep ? t.f + t.sweep * Math.sin((s.t - sel.start) * 0.9) : t.f;
        v += t.a * L * Math.exp(-((f - tf) ** 2) / 6);
      }
      const y = SP.y + SP.h - 20 - Math.min(1, v) * (SP.h - 60);
      if (f === 0) ctx.moveTo(fx(f), y);
      else ctx.lineTo(fx(f), y);
    }
    ctx.stroke();
    ctx.fillStyle = C.sand;
    ctx.fillText(sel.tones.length ? `${sel.tones.length} tonal line${sel.tones.length > 1 ? 's' : ''}${sel.tones.some((t) => t.sweep) ? ' · sweeping' : ''}` : 'no tonal lines', SP.x + 10, SP.y + 20);
    const drift = sel.kind === 'trawler' ? 'wandering' : Math.abs(sel.drift) < 0.1 ? 'steady' : sel.drift > 0 ? 'drifting right' : 'drifting left';
    ctx.fillText(`bearing ${Math.round(bearingAt(sel, s.t)).toString().padStart(3, '0')}° · ${drift}`, SP.x + 10, SP.y + 36);
  }

  j.drawParticles(ctx);
  j.drawOverlay(ctx, w, h);
}
