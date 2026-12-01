/**
 * Aerial refuelling (probe-and-drogue) — pure flight model, unit-tested in games.test.ts.
 *
 * Positions are metres in the receiver's frame: x right, y up, z = distance from the probe tip back
 * to the basket (positive = basket ahead). The receiver flies the probe into the basket with a closure
 * rate of about two knots: too little and the coupling is incomplete (no fuel); too much and the hose
 * whips and the contact breaks (Wikipedia, "Aerial refueling").
 */
import { mulberry32, type Rand } from './rng';

export const KN = 1.943844; // knots per m/s
export const BASKET_R = 0.36; // capture radius, m
export const MIN_CLOSE_KN = 1;
export const MAX_CLOSE_KN = 4.5;

export interface RefuelLevel {
  n: number;
  title: string;
  brief: string;
  /** turbulence amplitude (m) and gust strength */
  turb: number;
  gust: number;
  night: boolean;
  time: number;
  /** seconds of connected flow needed to fill */
  fill: number;
}

export const LEVELS: RefuelLevel[] = [
  { n: 1, title: 'Smooth air', brief: 'Daylight, calm air. Settle behind and slightly below the basket, then close gently — about walking pace.', turb: 0.12, gust: 0, night: false, time: 120, fill: 14 },
  { n: 2, title: 'Light chop', brief: 'The basket bobs in the tanker’s wake. Don’t chase it — anticipate, and keep your closure steady.', turb: 0.35, gust: 0.25, night: false, time: 120, fill: 18 },
  { n: 3, title: 'Night', brief: 'Only the basket’s lights are visible. Same technique, fewer cues.', turb: 0.3, gust: 0.25, night: true, time: 120, fill: 18 },
  { n: 4, title: 'Low fuel, rough air', brief: 'Moderate turbulence and a deadline. Stay connected long enough to fill before time runs out.', turb: 0.55, gust: 0.5, night: false, time: 90, fill: 22 },
];

export interface Refuel {
  level: RefuelLevel;
  t: number;
  /** receiver probe position relative to the basket’s neutral point */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** basket offset from neutral (turbulence) */
  bx: number;
  by: number;
  gx: number;
  gy: number;
  connected: boolean;
  fuel: number; // 0..1
  contacts: number;
  whips: number;
  misses: number;
  /** seconds to wait after a bad contact before control is normal again */
  stagger: number;
  log: ('contact' | 'whip' | 'soft' | 'miss' | 'disconnect' | 'full')[];
  over: boolean;
  won: boolean;
  paused: boolean;
  rand: Rand;
  phase: number[];
}

export function createRefuel(seed: number, i: number): Refuel {
  const rand = mulberry32(seed ^ (i * 2654435761));
  return {
    level: LEVELS[i],
    t: 0,
    x: (rand() - 0.5) * 3,
    y: -1.2 - rand(),
    z: 14,
    vx: 0,
    vy: 0,
    vz: 0,
    bx: 0,
    by: 0,
    gx: 0,
    gy: 0,
    connected: false,
    fuel: 0,
    contacts: 0,
    whips: 0,
    misses: 0,
    stagger: 0,
    log: [],
    over: false,
    won: false,
    paused: true,
    rand,
    phase: [rand() * 9, rand() * 9, rand() * 9, rand() * 9],
  };
}

/** Input: lateral/vertical stick (-1..1) and throttle (-1..1, +1 = close on the basket). */
export function stepRefuel(s: Refuel, dt: number, ax: number, ay: number, thr: number) {
  if (s.over) return;
  const L = s.level;
  s.t += dt;

  // Basket wander: a few slow sines plus decaying gusts.
  const p = s.phase;
  s.gx *= Math.exp(-1.2 * dt);
  s.gy *= Math.exp(-1.2 * dt);
  if (L.gust && s.rand() < dt * 0.35) {
    s.gx += (s.rand() - 0.5) * L.gust * 2.4;
    s.gy += (s.rand() - 0.5) * L.gust * 2;
  }
  s.bx = L.turb * (Math.sin(s.t * 0.7 + p[0]) + 0.5 * Math.sin(s.t * 1.9 + p[1])) + s.gx;
  s.by = L.turb * 0.8 * (Math.sin(s.t * 0.9 + p[2]) + 0.4 * Math.sin(s.t * 2.3 + p[3])) + s.gy;

  // Receiver dynamics: control acceleration, damping, and the same air nudging the receiver a little.
  const ctl = s.stagger > 0 ? 0.35 : 1;
  s.stagger = Math.max(0, s.stagger - dt);
  s.vx += (ax * 2.0 * ctl - s.vx * 1.6) * dt + s.gx * 0.15 * dt;
  s.vy += (ay * 1.8 * ctl - s.vy * 1.6) * dt + s.gy * 0.15 * dt;
  s.vz += (thr * 0.9 * ctl - s.vz * 0.35) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z -= s.vz * dt; // vz > 0 closes the gap

  const dx = s.x - s.bx;
  const dy = s.y - s.by;
  const close = s.vz * KN;

  if (!s.connected) {
    if (s.z <= 0) {
      if (Math.hypot(dx, dy) > BASKET_R) {
        s.misses++;
        s.log.push('miss');
        s.z = 2.5;
        s.vz = -0.6;
      } else if (close < MIN_CLOSE_KN) {
        s.log.push('soft');
        s.z = 0.8;
        s.vz = -0.3;
      } else if (close > MAX_CLOSE_KN) {
        s.whips++;
        s.log.push('whip');
        s.z = 4;
        s.vz = -1.2;
        s.vx += (s.rand() - 0.5) * 2;
        s.stagger = 1.5;
      } else {
        s.connected = true;
        s.contacts++;
        s.log.push('contact');
      }
    }
  } else {
    // Connected: the hose takes up slack; stay within the refuelling window or the probe pulls out.
    const inWindow = s.z <= 0.4 && s.z >= -2.6 && Math.hypot(dx, dy) < 1.3;
    if (inWindow) {
      s.fuel = Math.min(1, s.fuel + dt / L.fill);
      if (s.fuel >= 1) {
        s.log.push('full');
        s.over = true;
        s.won = true;
      }
    } else {
      s.connected = false;
      s.log.push('disconnect');
      s.z = Math.max(s.z, 1.5);
      s.vz = Math.min(s.vz, -0.4);
    }
  }

  // keep the receiver in a sensible box
  s.x = Math.max(-8, Math.min(8, s.x));
  s.y = Math.max(-6, Math.min(4, s.y));
  s.z = Math.min(30, s.z);
  if (!s.over && s.t >= L.time) {
    s.over = true;
    s.won = false;
  }
}
