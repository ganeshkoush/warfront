/**
 * Berlin Airlift — pure game logic (no DOM), unit-tested in games.test.ts.
 *
 * Transports fly in along the three air corridors. Before each one reaches the decision fix outside
 * the city, the player assigns it a Berlin airfield. When it arrives, a runway must be free: as under
 * William Tunner's rules after "Black Friday" (13 Aug 1948), each aircraft gets one chance to land;
 * if it misses, it flies home with its cargo. The city's food and coal stocks drain all the time.
 */
import { mulberry32, type Rand } from './rng';

export type FieldId = 'tempelhof' | 'gatow' | 'tegel';
export type Cargo = 'food' | 'coal';

export interface Field {
  id: FieldId;
  name: string;
  x: number;
  y: number;
  /** each runway is busy until this game time (s) */
  runways: number[];
  /** seconds a landing occupies a runway */
  occ: number;
  open: boolean;
  /** weather / repair: occupancy multiplier and runway closures until time */
  fogUntil: number;
  closedUntil: number[];
}

export interface Plane {
  id: number;
  corridor: 0 | 1 | 2;
  cargo: Cargo;
  /** 0→1 along the corridor to the fix, then 0→1 from fix to field */
  t: number;
  phase: 'inbound' | 'final' | 'missed' | 'landed';
  field?: FieldId;
  x: number;
  y: number;
  /** timer for the missed / landed animation */
  anim: number;
}

export interface Day {
  n: number;
  title: string;
  when: string;
  brief: string;
  spawn: number;
  fields: FieldId[];
  coalRate: number;
  foodRate: number;
  fog: number; // fog events per day
  repairs: number; // runway repairs per day
  coalShare: number;
}

export const DAYS: Day[] = [
  { n: 1, title: 'The first days', when: 'Late June 1948', brief: 'The blockade has cut road, rail and canal links. Two airfields, Tempelhof (two runways) and Gatow (one), take everything.', spawn: 3.6, fields: ['tempelhof', 'gatow'], coalRate: 0.9, foodRate: 1.3, fog: 0, repairs: 0, coalShare: 0.4 },
  { n: 2, title: 'Black Friday', when: '13 August 1948', brief: 'Low cloud and rain over Berlin. After this day, every aircraft got one chance to land — a missed approach meant flying home and rejoining the flow.', spawn: 3.2, fields: ['tempelhof', 'gatow'], coalRate: 1.0, foodRate: 1.3, fog: 3, repairs: 1, coalShare: 0.45 },
  { n: 3, title: 'Tegel opens', when: 'Autumn 1948', brief: 'A new airfield at Tegel, in the French sector, was built in under 90 days, its first runway largely by hand. Three fields now — and more aircraft.', spawn: 2.5, fields: ['tempelhof', 'gatow', 'tegel'], coalRate: 1.3, foodRate: 1.4, fog: 2, repairs: 2, coalShare: 0.5 },
  { n: 4, title: 'Winter', when: 'Winter 1948–49', brief: 'Heating and power mean coal demand climbs. Fog comes and goes; runways laid on rubble need constant repair.', spawn: 2.3, fields: ['tempelhof', 'gatow', 'tegel'], coalRate: 2.1, foodRate: 1.3, fog: 4, repairs: 2, coalShare: 0.62 },
  { n: 5, title: 'At full stretch', when: 'Spring 1949', brief: 'The air bridge at its peak: aircraft every couple of minutes, all day. The blockade was lifted on 12 May 1949.', spawn: 1.9, fields: ['tempelhof', 'gatow', 'tegel'], coalRate: 1.7, foodRate: 1.6, fog: 2, repairs: 2, coalShare: 0.55 },
];

export const DAY_LENGTH = 75;
export const W = 960;
export const H = 540;
/** corridor entry points (left edge) for the north (Hamburg), centre (Hannover) and south (Frankfurt) corridors */
export const CORRIDORS: [number, number][] = [
  [-20, 70],
  [-20, 300],
  [-20, 500],
];
export const FIX: [number, number] = [610, 275];
const FIELD_POS: Record<FieldId, { name: string; x: number; y: number; runways: number; occ: number }> = {
  tegel: { name: 'Tegel', x: 742, y: 200, runways: 1, occ: 6.5 },
  gatow: { name: 'Gatow', x: 690, y: 330, runways: 1, occ: 6 },
  tempelhof: { name: 'Tempelhof', x: 808, y: 312, runways: 2, occ: 6 },
};
export const FIELD_KEYS: FieldId[] = ['tempelhof', 'gatow', 'tegel'];

/** Corridor flight time (s) and fix→field time (s). */
const LEG1 = 15;
const LEG2 = 3.2;

export interface Airlift {
  day: Day;
  time: number;
  food: number;
  coal: number;
  planes: Plane[];
  fields: Record<FieldId, Field>;
  next: number;
  seq: number;
  landed: number;
  missed: number;
  landedFood: number;
  landedCoal: number;
  selected: number | null;
  events: { at: number; kind: 'fog' | 'repair'; field: FieldId; dur: number }[];
  /** messages for the HUD / juice, drained by the component */
  log: { kind: 'landed' | 'missed' | 'fog' | 'repair' | 'clear'; plane?: Plane; field?: FieldId }[];
  over: boolean;
  failed: boolean;
  paused: boolean;
  rand: Rand;
}

export function createAirlift(seed: number, dayIndex: number): Airlift {
  const day = DAYS[dayIndex];
  const rand = mulberry32(seed + dayIndex * 7919);
  const fields = Object.fromEntries(
    FIELD_KEYS.map((id) => {
      const f = FIELD_POS[id];
      return [id, { id, name: f.name, x: f.x, y: f.y, runways: Array(f.runways).fill(0), occ: f.occ, open: day.fields.includes(id), fogUntil: 0, closedUntil: Array(f.runways).fill(0) } satisfies Field];
    }),
  ) as Record<FieldId, Field>;
  const events: Airlift['events'] = [];
  const open = day.fields;
  for (let i = 0; i < day.fog; i++) events.push({ at: 12 + rand() * (DAY_LENGTH - 25), kind: 'fog', field: open[Math.floor(rand() * open.length)], dur: 12 + rand() * 8 });
  for (let i = 0; i < day.repairs; i++) events.push({ at: 10 + rand() * (DAY_LENGTH - 22), kind: 'repair', field: open[Math.floor(rand() * open.length)], dur: 10 + rand() * 6 });
  events.sort((a, b) => a.at - b.at);
  return { day, time: 0, food: 70, coal: 70, planes: [], fields, next: 0.8, seq: 0, landed: 0, missed: 0, landedFood: 0, landedCoal: 0, selected: null, events, log: [], over: false, failed: false, paused: true, rand };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Is a runway at this field free at time `at`? Returns the runway index or -1. */
export function freeRunway(f: Field, at: number) {
  for (let i = 0; i < f.runways.length; i++) if (f.runways[i] <= at && f.closedUntil[i] <= at) return i;
  return -1;
}

export function occupancy(f: Field, at: number) {
  return f.occ * (f.fogUntil > at ? 1.7 : 1);
}

/** Assign a plane (default: the selected one, else the unassigned plane nearest the fix). */
export function assign(s: Airlift, field: FieldId, planeId?: number | null): Plane | null {
  if (!s.fields[field].open) return null;
  const id = planeId ?? s.selected;
  let p = id != null ? s.planes.find((q) => q.id === id && q.phase === 'inbound') : undefined;
  if (!p) p = s.planes.filter((q) => q.phase === 'inbound' && !q.field).sort((a, b) => b.t - a.t)[0];
  if (!p) return null;
  p.field = field;
  s.selected = null;
  return p;
}

/** Next unassigned plane after the selected one (for keyboard play). */
export function cycleSelect(s: Airlift) {
  const list = s.planes.filter((q) => q.phase === 'inbound' && !q.field).sort((a, b) => b.t - a.t);
  if (!list.length) return (s.selected = null);
  const i = list.findIndex((q) => q.id === s.selected);
  s.selected = list[(i + 1) % list.length].id;
  return s.selected;
}

export function stepAirlift(s: Airlift, dt: number) {
  if (s.over) return;
  s.time += dt;
  const { day } = s;

  // demand
  s.food -= day.foodRate * dt;
  s.coal -= day.coalRate * dt;

  // weather and repairs
  while (s.events.length && s.events[0].at <= s.time) {
    const e = s.events.shift()!;
    const f = s.fields[e.field];
    if (e.kind === 'fog') f.fogUntil = s.time + e.dur;
    else f.closedUntil[Math.floor(s.rand() * f.runways.length)] = s.time + e.dur;
    s.log.push({ kind: e.kind, field: e.field });
  }

  // arrivals
  if (s.time >= s.next && s.time < DAY_LENGTH - LEG1 * 0.6) {
    const corridor = Math.floor(s.rand() * 3) as 0 | 1 | 2;
    const [x, y] = CORRIDORS[corridor];
    s.planes.push({ id: ++s.seq, corridor, cargo: s.rand() < day.coalShare ? 'coal' : 'food', t: 0, phase: 'inbound', x, y, anim: 0 });
    s.next = s.time + day.spawn * (0.75 + s.rand() * 0.5);
  }

  for (const p of s.planes) {
    if (p.phase === 'inbound') {
      p.t += dt / LEG1;
      const [x0, y0] = CORRIDORS[p.corridor];
      p.x = lerp(x0, FIX[0], p.t);
      p.y = lerp(y0, FIX[1], p.t);
      if (p.t >= 1) {
        if (p.field) {
          p.phase = 'final';
          p.t = 0;
        } else {
          p.phase = 'missed';
          p.anim = 0;
          s.missed++;
          s.log.push({ kind: 'missed', plane: p });
          if (s.selected === p.id) s.selected = null;
        }
      }
    } else if (p.phase === 'final') {
      const f = s.fields[p.field!];
      p.t += dt / LEG2;
      p.x = lerp(FIX[0], f.x, p.t);
      p.y = lerp(FIX[1], f.y, p.t);
      if (p.t >= 1) {
        const r = freeRunway(f, s.time);
        if (r >= 0) {
          f.runways[r] = s.time + occupancy(f, s.time);
          p.phase = 'landed';
          p.anim = 0;
          s.landed++;
          if (p.cargo === 'food') {
            s.food = Math.min(100, s.food + 9);
            s.landedFood++;
          } else {
            s.coal = Math.min(100, s.coal + 9);
            s.landedCoal++;
          }
          s.log.push({ kind: 'landed', plane: p, field: f.id });
        } else {
          p.phase = 'missed';
          p.anim = 0;
          s.missed++;
          s.log.push({ kind: 'missed', plane: p, field: f.id });
        }
      }
    } else {
      p.anim += dt;
      if (p.phase === 'missed') {
        // climb away and turn back west
        p.x -= 140 * dt;
        p.y += Math.sin(p.anim * 2) * 30 * dt - 10 * dt;
      }
    }
  }
  s.planes = s.planes.filter((p) => !(p.phase === 'landed' && p.anim > 1.2) && !(p.phase === 'missed' && p.x < -40));

  if (s.food <= 0 || s.coal <= 0) {
    s.food = Math.max(0, s.food);
    s.coal = Math.max(0, s.coal);
    s.over = true;
    s.failed = true;
  } else if (s.time >= DAY_LENGTH) {
    s.over = true;
    s.log.push({ kind: 'clear' });
  }
}
