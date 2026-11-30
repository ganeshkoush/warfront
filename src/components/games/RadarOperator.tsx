'use client';

/**
 * Radar Operator — a teaching simulation of a surveillance radar display (a "PPI scope").
 * A beam sweeps round; each contact's echo lights up as the beam passes and then fades. Select a
 * contact to read its track data — speed, altitude, heading, echo strength and transponder (IFF)
 * reply — and classify it. Nothing to shoot at: the skill is reading the clues.
 *
 * The four classes use broad, generic figures typical of each kind of object, not data for any
 * real aircraft or system.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { mulberry32, between, pickOne, shuffle, type Rand } from './rng';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { cls } from '@/lib/format';

type Kind = 'Airliner' | 'Fighter' | 'Drone' | 'Birds';
const KINDS: Kind[] = ['Airliner', 'Fighter', 'Drone', 'Birds'];

interface Contact {
  id: string;
  kind: Kind;
  /** polar position: bearing (deg) and range (km), and motion */
  bearing: number;
  range: number;
  speed: number; // km/h
  alt: number; // m
  heading: number; // deg
  echo: 'Strong' | 'Medium' | 'Weak' | 'Intermittent';
  iff: 'Civil transponder reply' | 'Military IFF reply' | 'No reply';
  manoeuvring: boolean;
}

const WHY: Record<Kind, string> = {
  Airliner: 'Airliners cruise at roughly 800–900 km/h near 10–12 km altitude on steady headings along air routes, and their civil transponders reply with an identity code and altitude.',
  Fighter: 'Military jets can fly much faster and change heading and altitude sharply. Their IFF ("identification friend or foe") replies on military modes — an unknown jet may not reply at all.',
  Drone: 'Small drones are slow, often low, and give weak echoes because they are small; many carry no transponder, which is why they are hard to identify.',
  Birds: 'Flocks of birds are slow (tens of km/h), low, and give weak, flickering echoes. Radar operators learn to filter them out — early radars were often confused by them.',
};

function makeContact(r: Rand, i: number): Contact {
  const kind = pickOne(r, KINDS);
  const base = { id: `C${String(i + 1).padStart(2, '0')}`, kind, bearing: between(r, 0, 360), range: between(r, 40, 140), heading: Math.round(between(r, 0, 360)) };
  switch (kind) {
    case 'Airliner':
      return { ...base, speed: Math.round(between(r, 780, 900)), alt: Math.round(between(r, 9500, 12000) / 100) * 100, echo: 'Strong', iff: 'Civil transponder reply', manoeuvring: false };
    case 'Fighter':
      return { ...base, speed: Math.round(between(r, 650, 1500)), alt: Math.round(between(r, 1500, 14000) / 100) * 100, echo: pickOne(r, ['Medium', 'Weak'] as const), iff: pickOne(r, ['Military IFF reply', 'No reply'] as const), manoeuvring: r() > 0.3 };
    case 'Drone':
      return { ...base, speed: Math.round(between(r, 90, 220)), alt: Math.round(between(r, 300, 4500) / 50) * 50, echo: 'Weak', iff: pickOne(r, ['No reply', 'No reply', 'Military IFF reply'] as const), manoeuvring: r() > 0.6, range: between(r, 25, 90) };
    default:
      return { ...base, speed: Math.round(between(r, 30, 75)), alt: Math.round(between(r, 50, 900) / 10) * 10, echo: 'Intermittent', iff: 'No reply', manoeuvring: r() > 0.5, range: between(r, 10, 50) };
  }
}

const ROUNDS = 8;
const MAX_RANGE = 150;

export default function RadarOperator({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const contacts = useMemo(() => {
    const r = mulberry32(seed);
    // Make sure every class appears at least once, then fill the rest at random.
    const kinds = shuffle(r, [...KINDS, ...Array.from({ length: ROUNDS - 4 }, () => pickOne(r, KINDS))]);
    return kinds.map((k, i) => {
      let c = makeContact(r, i);
      while (c.kind !== k) c = makeContact(r, i);
      return c;
    });
  }, [seed]);
  const [answers, setAnswers] = useState<Record<string, Kind>>({});
  const [sel, setSel] = useState<string>(contacts[0].id);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = contacts.filter((c) => !answers[c.id]).slice(0, 3); // up to three tracks on screen at once
  const liveIds = live.map((c) => c.id).join(',');
  const current = contacts.find((c) => c.id === sel && !answers[c.id]) ?? live[0];
  const done = Object.keys(answers).length === ROUNDS;

  // The scope: sweep + fading echoes, drawn on a canvas each frame.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = cv.clientWidth;
    cv.width = cv.height = size * dpr;
    ctx.scale(dpr, dpr);
    const c = size / 2;
    const R = c - 6;
    const animate = motionLevel() !== 'off';
    const lit = new Map<string, number>(); // last time each echo was painted
    let t0 = -1; // set from the first frame's timestamp
    let raf = 0;
    const tracks = contacts.filter((x) => liveIds.split(',').includes(x.id));
    const posOf = (k: Contact, secs: number) => {
      // Contacts drift slowly along their heading (time-compressed so movement is visible).
      const dKm = (k.speed / 3600) * secs * 6;
      const bx = Math.sin((k.bearing * Math.PI) / 180) * k.range + Math.sin((k.heading * Math.PI) / 180) * dKm;
      const by = -Math.cos((k.bearing * Math.PI) / 180) * k.range - Math.cos((k.heading * Math.PI) / 180) * dKm;
      return [c + (bx / MAX_RANGE) * R, c + (by / MAX_RANGE) * R] as const;
    };
    const draw = (now: number) => {
      if (t0 < 0) t0 = now;
      const secs = (now - t0) / 1000;
      const sweep = animate ? (secs * 90) % 360 : -1; // degrees, one turn every 4 s
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#07100b';
      ctx.beginPath();
      ctx.arc(c, c, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(126,145,104,.35)';
      ctx.lineWidth = 1;
      for (const k of [0.25, 0.5, 0.75, 1]) {
        ctx.beginPath();
        ctx.arc(c, c, R * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(c - R, c);
      ctx.lineTo(c + R, c);
      ctx.moveTo(c, c - R);
      ctx.lineTo(c, c + R);
      ctx.stroke();
      if (sweep >= 0) {
        // Sweep: a bright line trailing a fading wedge.
        const a = ((sweep - 90) * Math.PI) / 180;
        const g = ctx.createConicGradient ? ctx.createConicGradient(a - 0.9, c, c) : null;
        if (g) {
          g.addColorStop(0, 'rgba(143,191,122,0)');
          g.addColorStop(0.143, 'rgba(143,191,122,.22)');
          g.addColorStop(0.1431, 'rgba(143,191,122,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(c, c);
          ctx.arc(c, c, R, a - 0.9, a);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(180,230,150,.9)';
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R);
        ctx.stroke();
      }
      for (const k of tracks) {
        const [x, y] = posOf(k, secs);
        const brg = ((Math.atan2(x - c, -(y - c)) * 180) / Math.PI + 360) % 360;
        if (sweep < 0 || Math.abs(((sweep - brg + 540) % 360) - 180) > 176) lit.set(k.id, secs);
        const age = sweep < 0 ? 0 : secs - (lit.get(k.id) ?? -10);
        let alpha = Math.max(0, 1 - age / 3.6);
        if (k.echo === 'Intermittent' && Math.sin(secs * 9 + k.range) > 0.2) alpha *= 0.25;
        const size2 = k.echo === 'Strong' ? 5 : k.echo === 'Medium' ? 4 : 3;
        ctx.fillStyle = `rgba(190,240,160,${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, size2, 0, Math.PI * 2);
        ctx.fill();
        if (k.id === current?.id) {
          ctx.strokeStyle = '#d55d51';
          ctx.strokeRect(x - 10, y - 10, 20, 20);
        }
        ctx.fillStyle = `rgba(200,191,168,${Math.max(0.35, alpha)})`;
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(k.id, x + 9, y - 8);
      }
      if (animate) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [contacts, liveIds, current?.id]);

  const classify = (k: Kind) => {
    if (!current) return;
    play(k === current.kind ? 'correct' : 'wrong');
    setAnswers((a) => ({ ...a, [current.id]: k }));
  };

  if (done) {
    const reviews: Review[] = contacts.map((c) => ({
      label: `${c.id}: you said ${answers[c.id]}, it was ${c.kind === 'Birds' ? 'a flock of birds' : `a${c.kind === 'Airliner' ? 'n' : ''} ${c.kind.toLowerCase()}`}`,
      ok: answers[c.id] === c.kind,
      explain: `${c.speed.toLocaleString('en-GB')} km/h at ${c.alt.toLocaleString('en-GB')} m, ${c.echo.toLowerCase()} echo, ${c.iff.toLowerCase()}. ${WHY[c.kind]}`,
      link: { href: '/articles/radar-invention-that-changed-the-war', label: 'How radar changed the war' },
    }));
    const score = reviews.filter((r) => r.ok).length;
    return (
      <GameShell n="01" title="Radar Operator" onExit={onExit}>
        <Result id="radar" daily={daily} score={score} of={ROUNDS} reviews={reviews} onAgain={onAgain} onExit={onExit} note="Real operators combine these clues with flight plans, other sensors and procedures — identification is never a single reading." />
      </GameShell>
    );
  }

  return (
    <GameShell n="01" title="Radar Operator" status={`${Object.keys(answers).length} / ${ROUNDS} classified`} onExit={onExit}>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <canvas ref={canvas} className="aspect-square w-full max-w-[520px]" role="img" aria-label="Radar display. Contacts are listed beside it." />
          <p className="mono-sm mt-2 text-steel">Range rings every {MAX_RANGE / 4} km · north up · motion time-compressed</p>
        </div>
        <div className="lg:col-span-6">
          <p className="text-[15px] leading-relaxed text-sand">
            A surveillance radar measures where an echo is and how it moves. A transponder adds identity: civil aircraft reply with a code and altitude; military aircraft use IFF modes. Select a contact, read its track and classify it.
          </p>
          <div role="group" aria-label="Contacts on the scope" className="mt-4 flex flex-wrap gap-2">
            {live.map((c) => (
              <button key={c.id} type="button" aria-pressed={current?.id === c.id} onClick={() => setSel(c.id)} className={cls('chip', current?.id === c.id && 'border-signal text-paper')}>
                {c.id}
              </button>
            ))}
          </div>
          {current && (
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[var(--line)] py-4">
              {(
                [
                  ['Speed', `${current.speed.toLocaleString('en-GB')} km/h`],
                  ['Altitude', `${current.alt.toLocaleString('en-GB')} m`],
                  ['Heading', `${String(current.heading).padStart(3, '0')}°${current.manoeuvring ? ' · changing' : ' · steady'}`],
                  ['Echo', current.echo],
                  ['Transponder', current.iff],
                  ['Range', `${Math.round(current.range)} km`],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="mono-sm text-steel">{k}</dt>
                  <dd className="mt-0.5 font-mono text-[14px] text-paper">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mono-sm mt-4 text-steel">Classify {current?.id}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button key={k} type="button" onClick={() => classify(k)} className="btn justify-center text-paper">
                {k === 'Birds' ? 'Bird flock' : k}
              </button>
            ))}
          </div>
        </div>
      </div>
    </GameShell>
  );
}
