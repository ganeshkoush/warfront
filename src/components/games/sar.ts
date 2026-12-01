/**
 * Search and Rescue — pure model, unit-tested in games.test.ts.
 * A helicopter searches the sea around a last known position (the "datum") for people in the water.
 * Survivors drift with the current, so the datum moves too. Spot them within visual range, then hover
 * steadily over each one while the winch lifts them aboard, before fuel runs out. Generic and simplified.
 */
import { mulberry32, type Rand } from './rng';

export const WORLD = { w: 2400, h: 1500 };

export interface Sortie {
  n: number;
  title: string;
  brief: string;
  survivors: number;
  vis: number; // visual detection range, px (world units ≈ metres / 2)
  wind: number;
  night: boolean;
  fuel: number; // seconds of flight
  spread: number; // how far survivors scatter from the datum
}

export const SORTIES: Sortie[] = [
  { n: 1, title: 'Day, light swell', brief: 'A yacht has sunk. Three people are in the water near the datum. Search systematically, then hover over each survivor to winch them up.', survivors: 3, vis: 150, wind: 8, night: false, fuel: 150, spread: 260 },
  { n: 2, title: 'Sea fog', brief: 'Visibility has dropped. A sweep that is too wide leaves gaps — tighten your pattern.', survivors: 3, vis: 95, wind: 12, night: false, fuel: 170, spread: 300 },
  { n: 3, title: 'Night, thermal camera', brief: 'Only the thermal camera sees warm bodies in the cold sea — its field is narrow. Wind gusts make the hover harder.', survivors: 4, vis: 80, wind: 18, night: true, fuel: 200, spread: 320 },
];

export interface Survivor {
  x: number;
  y: number;
  spotted: boolean;
  rescued: boolean;
  winch: number; // 0..1
}

export interface Sar {
  sortie: Sortie;
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  fuel: number;
  datum: { x: number; y: number };
  current: { x: number; y: number };
  survivors: Survivor[];
  /** coarse grid of searched cells for the coverage trail */
  seen: Uint8Array;
  gust: { x: number; y: number };
  log: ('spot' | 'winch' | 'rescued' | 'lowfuel')[];
  lowWarned: boolean;
  over: boolean;
  paused: boolean;
  rand: Rand;
}

export const CELL = 40;
export const COLS = Math.ceil(WORLD.w / CELL);
export const ROWS = Math.ceil(WORLD.h / CELL);
export const HOVER_R = 26;
export const HOVER_V = 22;
export const WINCH_TIME = 4;

export function createSar(seed: number, i: number): Sar {
  const S = SORTIES[i];
  const rand = mulberry32(seed + i * 31337);
  const datum = { x: WORLD.w * (0.55 + rand() * 0.2), y: WORLD.h * (0.35 + rand() * 0.3) };
  const ang = rand() * Math.PI * 2;
  const current = { x: Math.cos(ang) * 4, y: Math.sin(ang) * 4 };
  const survivors = Array.from({ length: S.survivors }, () => {
    const a = rand() * Math.PI * 2;
    const r = S.spread * (0.25 + rand() * 0.75);
    return { x: datum.x + Math.cos(a) * r, y: datum.y + Math.sin(a) * r, spotted: false, rescued: false, winch: 0 };
  });
  return { sortie: S, t: 0, x: 160, y: WORLD.h / 2, vx: 0, vy: 0, heading: 0, fuel: S.fuel, datum, current, survivors, seen: new Uint8Array(COLS * ROWS), gust: { x: 0, y: 0 }, log: [], lowWarned: false, over: false, paused: true, rand };
}

/** ax, ay: −1..1 stick input (screen directions). */
export function stepSar(s: Sar, dt: number, ax: number, ay: number) {
  if (s.over) return;
  const S = s.sortie;
  s.t += dt;
  s.fuel -= dt;

  // wind gusts push the helicopter, mostly felt in the hover
  if (s.rand() < dt * 0.6) {
    s.gust.x += (s.rand() - 0.5) * S.wind * 2;
    s.gust.y += (s.rand() - 0.5) * S.wind * 2;
  }
  s.gust.x *= Math.exp(-0.8 * dt);
  s.gust.y *= Math.exp(-0.8 * dt);

  const acc = 160;
  s.vx += (ax * acc - s.vx * 0.9) * dt + s.gust.x * dt;
  s.vy += (ay * acc - s.vy * 0.9) * dt + s.gust.y * dt;
  const sp = Math.hypot(s.vx, s.vy);
  const max = 190;
  if (sp > max) {
    s.vx *= max / sp;
    s.vy *= max / sp;
  }
  s.x = Math.max(0, Math.min(WORLD.w, s.x + s.vx * dt));
  s.y = Math.max(0, Math.min(WORLD.h, s.y + s.vy * dt));
  if (sp > 8) s.heading = Math.atan2(s.vy, s.vx);

  // drift: survivors and the datum move with the current
  s.datum.x += s.current.x * dt;
  s.datum.y += s.current.y * dt;
  for (const v of s.survivors)
    if (!v.rescued) {
      v.x += s.current.x * dt;
      v.y += s.current.y * dt;
    }

  // coverage
  const r = S.vis;
  for (let cy = Math.floor((s.y - r) / CELL); cy <= Math.floor((s.y + r) / CELL); cy++)
    for (let cx = Math.floor((s.x - r) / CELL); cx <= Math.floor((s.x + r) / CELL); cx++) {
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) continue;
      if (Math.hypot(cx * CELL + CELL / 2 - s.x, cy * CELL + CELL / 2 - s.y) < r) s.seen[cy * COLS + cx] = 1;
    }

  for (const v of s.survivors) {
    if (v.rescued) continue;
    const d = Math.hypot(v.x - s.x, v.y - s.y);
    if (!v.spotted && d < S.vis) {
      v.spotted = true;
      s.log.push('spot');
    }
    if (v.spotted) {
      const steady = d < HOVER_R && Math.hypot(s.vx, s.vy) < HOVER_V;
      if (steady) {
        if (v.winch === 0) s.log.push('winch');
        v.winch = Math.min(1, v.winch + dt / WINCH_TIME);
        if (v.winch >= 1) {
          v.rescued = true;
          s.log.push('rescued');
        }
      } else v.winch = Math.max(0, v.winch - dt / (WINCH_TIME * 2));
    }
  }

  if (!s.lowWarned && s.fuel < 25) {
    s.lowWarned = true;
    s.log.push('lowfuel');
  }
  if (s.fuel <= 0 || s.survivors.every((v) => v.rescued)) {
    s.fuel = Math.max(0, s.fuel);
    s.over = true;
  }
}

export const coverage = (s: Sar) => s.seen.reduce((a, b) => a + b, 0) / s.seen.length;
