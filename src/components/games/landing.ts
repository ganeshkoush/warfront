/**
 * Carrier landing — pure approach model, unit-tested in games.test.ts.
 * The pilot "calls the ball" about ¾ mile out and flies the glide slope shown by the optical landing
 * system (the "meatball") with power, and the centreline with small corrections. The hook should
 * catch the target 3-wire. Grades follow the landing signal officer's scale (Wikipedia, "Landing
 * signal officer"): OK 4 · Fair 3 · Bolter 2.5 · No Grade 2 · Wave-off 1.
 * Distances and the glide-slope angle are typical, generic values — not any one ship.
 */
import { mulberry32, type Rand } from './rng';

export const START_D = 1200; // m from the ramp (~¾ nautical mile)
export const SPEED = 68; // m/s closing on the ramp
export const GS = (3.5 * Math.PI) / 180;
export const WIRES = [42, 54, 66, 78]; // m past the ramp; 3-wire = index 2
export const LAST_TRAP = 86;
export const HOOK_AIM = WIRES[2];

export interface Pass {
  n: number;
  title: string;
  brief: string;
  wind: number; // crosswind drift, m/s
  heave: number; // deck heave amplitude, m
  night: boolean;
  dusk: boolean;
}

export const PASSES: Pass[] = [
  { n: 1, title: 'Day, calm sea', brief: 'Call the ball. Power controls the glide slope: keep the amber ball level with the green datum lights. Small, early corrections.', wind: 0, heave: 0, night: false, dusk: false },
  { n: 2, title: 'Crosswind', brief: 'Wind across the deck drifts you off the centreline. Keep the lineup with small corrections — big ones cost glide slope.', wind: 1.4, heave: 0, night: false, dusk: false },
  { n: 3, title: 'Moving deck', brief: 'A swell lifts and drops the stern. Fly the average glide slope; don’t chase the deck.', wind: 0.6, heave: 1.4, night: false, dusk: false },
  { n: 4, title: 'Dusk', brief: 'Fading light, wind and swell together.', wind: 1.2, heave: 1.2, night: false, dusk: true },
  { n: 5, title: 'Night', brief: 'The ball, the datum and the deck lights are all you have.', wind: 1.0, heave: 1.0, night: true, dusk: false },
];

export type Grade = 'OK' | 'Fair' | 'No Grade' | 'Bolter' | 'Wave-off';
export const POINTS: Record<Grade, number> = { OK: 4, Fair: 3, Bolter: 2.5, 'No Grade': 2, 'Wave-off': 1 };

export interface Landing {
  pass: Pass;
  t: number;
  d: number; // distance to ramp (negative = over the deck)
  h: number; // hook height above the mean deck, m
  vh: number;
  y: number; // lateral offset from centreline, m (+ right)
  vy: number;
  power: number; // 0..1
  heaveNow: number;
  /** running sums for grading (last 600 m) */
  devSum: number;
  devN: number;
  lineSum: number;
  wire: number | null;
  grade: Grade | null;
  why: string;
  waveoff: boolean;
  over: boolean;
  paused: boolean;
  log: ('trap' | 'bolter' | 'waveoff' | 'low')[];
  rand: Rand;
  ph: number;
  lowWarned: boolean;
}

export const idealH = (d: number) => Math.tan(GS) * (d + HOOK_AIM);

export function createLanding(seed: number, i: number): Landing {
  const rand = mulberry32(seed + i * 104729);
  const d = START_D;
  return {
    pass: PASSES[i],
    t: 0,
    d,
    h: idealH(d) + (rand() - 0.5) * 5,
    vh: -SPEED * Math.tan(GS),
    y: (rand() - 0.5) * 10,
    vy: 0,
    power: 0.5,
    heaveNow: 0,
    devSum: 0,
    devN: 0,
    lineSum: 0,
    wire: null,
    grade: null,
    why: '',
    waveoff: false,
    over: false,
    paused: true,
    log: [],
    rand,
    ph: rand() * 6,
    lowWarned: false,
  };
}

/** throttle: -1..1 (change power), steer: -1..1 */
export function stepLanding(s: Landing, dt: number, throttle: number, steer: number) {
  if (s.over) return;
  const P = s.pass;
  s.t += dt;
  s.power = Math.max(0, Math.min(1, s.power + throttle * 0.55 * dt));
  // power sets the sink rate: 0.5 = on-speed descent along the glide slope
  const sinkOnGS = SPEED * Math.tan(GS);
  const targetVh = -sinkOnGS * (1 - (s.power - 0.5) * 2.2);
  s.vh += (targetVh - s.vh) * (1 - Math.exp(-1.6 * dt));
  s.h += s.vh * dt;
  // lineup: steering accelerates sideways; crosswind drifts
  s.vy += (steer * 3.2 - s.vy * 1.4) * dt;
  s.y += (s.vy + P.wind * Math.sin(s.t * 0.25 + s.ph)) * dt;
  s.d -= SPEED * dt;
  s.heaveNow = P.heave * Math.sin(s.t * 0.9 + s.ph);

  const dev = s.h - idealH(s.d);
  if (s.d < 600 && s.d > 0) {
    s.devSum += Math.abs(dev);
    s.devN++;
    s.lineSum += Math.abs(s.y);
  }
  if (!s.lowWarned && s.d > 0 && dev < -2.2) {
    s.lowWarned = true;
    s.log.push('low');
  }
  if (dev > -2.2) s.lowWarned = false;

  // LSO wave-off: dangerously low, or badly off the centreline, close in.
  if (s.d > 0 && s.d < 450 && (dev < -3.6 || Math.abs(s.y) > 11 || (s.d < 80 && s.h - s.heaveNow < 2))) {
    s.waveoff = true;
    s.grade = 'Wave-off';
    s.why = dev < -3.6 || s.h - s.heaveNow < 2 ? 'Too low close in — the LSO lit the wave-off lights. Add power and go around.' : 'Too far off the centreline close in — wave-off.';
    s.over = true;
    s.log.push('waveoff');
    return;
  }

  // touchdown: the hook meets the (heaving) deck past the ramp
  if (s.d <= 0 && s.h <= s.heaveNow) {
    const x = -s.d;
    const meanDev = s.devN ? s.devSum / s.devN : 0;
    const meanLine = s.devN ? s.lineSum / s.devN : 0;
    let wire = -1;
    let best = Infinity;
    WIRES.forEach((wx, i) => {
      if (Math.abs(x - wx) < best) {
        best = Math.abs(x - wx);
        wire = i;
      }
    });
    if (x > LAST_TRAP) {
      s.grade = 'Bolter';
      s.why = 'The hook touched down beyond the last wire. Full power on touchdown let you fly off safely and come round again.';
      s.log.push('bolter');
    } else {
      s.wire = wire + 1;
      if (s.wire === 3 && meanDev < 0.9 && meanLine < 2.2 && Math.abs(s.y) < 2.5) {
        s.grade = 'OK';
        s.why = 'Steady on glide slope and centreline, 3-wire.';
      } else if ((s.wire === 2 || s.wire === 3 || s.wire === 4) && meanDev < 1.8 && Math.abs(s.y) < 4) {
        s.grade = 'Fair';
        s.why = s.wire === 3 ? 'Target wire, with some deviations on the way down.' : `Caught the ${s.wire}-wire: ${s.wire < 3 ? 'a little low' : 'a little high'} at the ramp.`;
      } else {
        s.grade = 'No Grade';
        s.why = s.wire === 1 ? 'The 1-wire means you were low over the ramp — the most dangerous place to be.' : 'Large deviations or late corrections on the way down.';
      }
      s.log.push('trap');
    }
    s.over = true;
    return;
  }
  // flew past the deck without touching (very high)
  if (s.d < -LAST_TRAP - 40) {
    s.grade = 'Bolter';
    s.why = 'Too high to touch down on the landing area — a bolter.';
    s.over = true;
    s.log.push('bolter');
  }
}

/** Meatball position: −1 (bottom) … +1 (top), from glide-slope deviation in metres. */
export const ballOf = (dev: number) => Math.max(-1, Math.min(1, dev / 3.2));
