/**
 * Sonar Watch — pure model of a passive-sonar watch, unit-tested in games.test.ts.
 * Passive sonar only listens. Operators read two displays: a bearing–time "waterfall" (where is the
 * noise, and is its bearing changing?) and a frequency analysis (which steady tones does it make?).
 * Ships' propellers produce a "blade rate" — tonal lines at multiples of shaft speed × number of
 * blades — and machinery adds its own lines. The signatures below are generic and simplified.
 */
import { mulberry32, shuffle, type Rand } from './rng';

export type Kind = 'whale' | 'merchant' | 'trawler' | 'rain' | 'quiet';
export const KINDS: Kind[] = ['merchant', 'trawler', 'whale', 'quiet', 'rain'];
export const LABEL: Record<Kind, string> = {
  merchant: 'Merchant ship',
  trawler: 'Fishing trawler',
  whale: 'Whale',
  quiet: 'Quiet submarine',
  rain: 'Rain squall',
};
export const CLUE: Record<Kind, string> = {
  merchant: 'A loud, steady broadband trace with a slow bearing drift, and strong low tonal lines: a big, slow propeller (low blade rate) plus machinery hum.',
  trawler: 'A medium trace whose bearing wanders as the boat works its nets, and higher, rapidly beating propeller lines from a small, fast-turning screw.',
  whale: 'An intermittent trace — calls come and go — with tones that sweep up and down in pitch rather than holding steady.',
  quiet: 'A faint, steady trace barely above the noise with only one or two weak tonal lines. Being quiet is the whole design.',
  rain: 'Noise spread across a wide arc of bearings at once, mostly at high frequencies, with no tonal lines at all.',
};

export interface Contact {
  id: number;
  kind: Kind;
  bearing: number; // deg
  drift: number; // deg/s
  start: number;
  life: number;
  strength: number; // 0..1
  /** tonal lines (Hz) and their strengths */
  tones: { f: number; a: number; sweep?: number }[];
  answered: Kind | null;
  missed: boolean;
}

export const WATCH = 8;
export const LIFE = 26;
export const SPACING = 8.5;

export interface Sonar {
  t: number;
  contacts: Contact[];
  queue: Kind[];
  seq: number;
  next: number;
  selected: number | null;
  log: ({ kind: 'new' | 'correct' | 'wrong' | 'missed'; c: Contact })[];
  over: boolean;
  paused: boolean;
  rand: Rand;
}

function tonesFor(kind: Kind, r: Rand): Contact['tones'] {
  switch (kind) {
    case 'merchant': {
      const blade = 6 + r() * 4;
      return [1, 2, 3, 4].map((k) => ({ f: blade * k, a: 0.9 / k + 0.15 })).concat({ f: 50 + r() * 15, a: 0.55 });
    }
    case 'trawler': {
      const blade = 18 + r() * 8;
      return [1, 2, 3].map((k) => ({ f: blade * k, a: 0.7 / k + 0.15 })).concat({ f: 120 + r() * 40, a: 0.35 });
    }
    case 'whale':
      return [{ f: 40 + r() * 40, a: 0.6, sweep: 30 + r() * 30 }, { f: 160 + r() * 60, a: 0.3, sweep: 50 }];
    case 'quiet':
      return [{ f: 30 + r() * 30, a: 0.18 }, ...(r() > 0.5 ? [{ f: 90 + r() * 40, a: 0.12 }] : [])];
    case 'rain':
      return [];
  }
}

export function createSonar(seed: number): Sonar {
  const rand = mulberry32(seed ^ 0x50a7);
  // every kind at least once, then fill
  const queue = shuffle(rand, [...KINDS, ...shuffle(rand, KINDS).slice(0, WATCH - KINDS.length)]);
  return { t: 0, contacts: [], queue, seq: 0, next: 1.5, selected: null, log: [], over: false, paused: true, rand };
}

export function spawn(s: Sonar, kind: Kind): Contact {
  const r = s.rand;
  const strength = kind === 'merchant' ? 0.85 : kind === 'trawler' ? 0.6 : kind === 'whale' ? 0.55 : kind === 'quiet' ? 0.24 : 0.5;
  // keep new contacts away from live ones
  let bearing = r() * 360;
  for (let tries = 0; tries < 12 && s.contacts.some((c) => !c.answered && !c.missed && Math.abs(((c.bearing - bearing + 540) % 360) - 180) < 40); tries++) bearing = r() * 360;
  const drift = kind === 'trawler' ? 0 : (r() - 0.5) * (kind === 'merchant' ? 0.8 : 0.5);
  return { id: ++s.seq, kind, bearing, drift, start: s.t, life: LIFE, strength, tones: tonesFor(kind, r), answered: null, missed: false };
}

/** Bearing of a contact at time t (trawlers wander). */
export function bearingAt(c: Contact, t: number) {
  const dt = t - c.start;
  const wander = c.kind === 'trawler' ? 9 * Math.sin(dt * 0.35) + 4 * Math.sin(dt * 0.9) : 0;
  return (((c.bearing + c.drift * dt + wander) % 360) + 360) % 360;
}

/** Received broadband level (0..1) of a contact at time t (whales call intermittently). */
export function levelAt(c: Contact, t: number) {
  const dt = t - c.start;
  if (dt < 0 || dt > c.life) return 0;
  const env = Math.min(1, dt / 2.5) * Math.min(1, (c.life - dt) / 3);
  const gate = c.kind === 'whale' ? (Math.sin(dt * 1.3) > 0.1 ? 1 : 0.08) : 1;
  return c.strength * env * gate;
}

export function live(s: Sonar) {
  return s.contacts.filter((c) => !c.answered && !c.missed && s.t - c.start <= c.life);
}

export function classify(s: Sonar, kind: Kind, id?: number | null): Contact | null {
  const c = s.contacts.find((x) => x.id === (id ?? s.selected) && !x.answered && !x.missed);
  if (!c) return null;
  c.answered = kind;
  s.log.push({ kind: kind === c.kind ? 'correct' : 'wrong', c });
  if (s.selected === c.id) s.selected = live(s).find((x) => x.id !== c.id)?.id ?? null;
  return c;
}

export function stepSonar(s: Sonar, dt: number) {
  if (s.over) return;
  s.t += dt;
  if (s.queue.length && s.t >= s.next) {
    const c = spawn(s, s.queue.shift()!);
    s.contacts.push(c);
    s.log.push({ kind: 'new', c });
    if (s.selected == null) s.selected = c.id;
    s.next = s.t + SPACING;
  }
  for (const c of s.contacts)
    if (!c.answered && !c.missed && s.t - c.start > c.life) {
      c.missed = true;
      s.log.push({ kind: 'missed', c });
      if (s.selected === c.id) s.selected = live(s)[0]?.id ?? null;
    }
  if (!s.queue.length && s.contacts.length && s.contacts.every((c) => c.answered || c.missed)) s.over = true;
}
