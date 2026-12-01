import { describe, it, expect } from 'vitest';
import { createAirlift, stepAirlift, assign, DAY_LENGTH } from './airlift';
import { createRefuel, stepRefuel, KN } from './refuel';
import { createLanding, stepLanding, idealH, WIRES } from './landing';
import { createSonar, stepSonar, classify, spawn, levelAt, WATCH } from './sonar';
import { createSar, stepSar, coverage } from './sar';
import { caesar, vigenere, makePuzzles, clashes, applySub } from './cipher';

const run = <S>(s: S, step: (s: S, dt: number) => void, secs: number, dt = 1 / 60) => {
  for (let t = 0; t < secs; t += dt) step(s, dt);
};

describe('Berlin Airlift', () => {
  it('sends an unrouted aircraft home (one chance to land)', () => {
    const s = createAirlift(1, 0);
    s.paused = false;
    run(s, stepAirlift, 18);
    expect(s.missed).toBeGreaterThan(0);
    expect(s.landed).toBe(0);
  });
  it('lands an aircraft routed to a free runway and adds to stocks', () => {
    const s = createAirlift(2, 0);
    run(s, stepAirlift, 1.2);
    expect(assign(s, 'tempelhof')).not.toBeNull();
    const coal = s.coal;
    const food = s.food;
    run(s, stepAirlift, 18.5);
    expect(s.landed).toBe(1);
    expect(s.landedCoal + s.landedFood).toBe(1);
    expect(s.coal + s.food).toBeGreaterThan(coal + food - 2.2 * 18.5 + 5);
  });
  it('cannot route to Tegel before it opens', () => {
    const s = createAirlift(3, 0);
    run(s, stepAirlift, 1.2);
    expect(assign(s, 'tegel')).toBeNull();
  });
  it('fails the day when a stock reaches zero', () => {
    const s = createAirlift(4, 0);
    run(s, stepAirlift, DAY_LENGTH);
    expect(s.over).toBe(true);
    expect(s.failed).toBe(true);
  });
});

describe('Aerial refuelling', () => {
  it('connects at about two knots and refuses a fast or slow contact', () => {
    const mk = (vz: number) => {
      const s = createRefuel(1, 0);
      s.level = { ...s.level, turb: 0, gust: 0 };
      Object.assign(s, { x: 0, y: 0, z: 0.005, vz, bx: 0, by: 0 });
      stepRefuel(s, 1 / 60, 0, 0, 0);
      return s;
    };
    expect(mk(2 / KN).connected).toBe(true);
    expect(mk(0.2 / KN).connected).toBe(false);
    const fast = mk(7 / KN);
    expect(fast.connected).toBe(false);
    expect(fast.whips).toBe(1);
  });
  it('fills when held in the window', () => {
    const s = createRefuel(2, 0);
    s.level = { ...s.level, turb: 0, gust: 0 };
    Object.assign(s, { x: 0, y: 0, z: -0.5, vz: 0, vx: 0, vy: 0, connected: true });
    run(s, (st, dt) => stepRefuel(st, dt, 0, 0, 0), s.level.fill + 1);
    expect(s.won).toBe(true);
  });
});

describe('Carrier landing', () => {
  it('catches the 3-wire with an OK when flown on the glide slope', () => {
    const s = createLanding(5, 0);
    Object.assign(s, { h: idealH(s.d), y: 0, vy: 0 });
    run(s, (st, dt) => stepLanding(st, dt, 0, 0), 25);
    expect(s.over).toBe(true);
    expect(s.wire).toBe(3);
    expect(s.grade).toBe('OK');
  });
  it('waves off an approach that is far too low', () => {
    const s = createLanding(6, 0);
    Object.assign(s, { h: idealH(s.d) - 30, y: 0 });
    run(s, (st, dt) => stepLanding(st, dt, 0, 0), 25);
    expect(s.grade).toBe('Wave-off');
  });
  it('bolters when far too high', () => {
    const s = createLanding(7, 0);
    Object.assign(s, { h: idealH(s.d) + 40, y: 0 });
    run(s, (st, dt) => stepLanding(st, dt, 0, 0), 30);
    expect(s.grade).toBe('Bolter');
    expect(WIRES).toHaveLength(4);
  });
});

describe('Sonar watch', () => {
  it('queues every kind and ends after all contacts are resolved', () => {
    const s = createSonar(9);
    expect(s.queue).toHaveLength(WATCH);
    expect(new Set(s.queue).size).toBe(5);
    run(s, stepSonar, 120, 1 / 20);
    expect(s.over).toBe(true);
    expect(s.contacts.every((c) => c.missed)).toBe(true);
  });
  it('scores a correct classification', () => {
    const s = createSonar(10);
    run(s, stepSonar, 2, 1 / 20);
    const c = s.contacts[0];
    expect(classify(s, c.kind, c.id)?.answered).toBe(c.kind);
  });
  it('whales call intermittently; ships do not', () => {
    const s = createSonar(11);
    const whale = spawn(s, 'whale');
    const ship = spawn(s, 'merchant');
    const levels = (c: typeof whale) => Array.from({ length: 40 }, (_, i) => levelAt(c, c.start + 4 + i * 0.4));
    expect(Math.min(...levels(whale))).toBeLessThan(0.1);
    expect(Math.min(...levels(ship))).toBeGreaterThan(0.5);
  });
});

describe('Search and rescue', () => {
  it('rescues a survivor after a steady hover and tracks coverage', () => {
    const s = createSar(12, 0);
    s.sortie = { ...s.sortie, wind: 0 };
    const v = s.survivors[0];
    s.current = { x: 0, y: 0 };
    Object.assign(s, { x: v.x, y: v.y, vx: 0, vy: 0 });
    run(s, (st, dt) => stepSar(st, dt, 0, 0), 4.5);
    expect(v.rescued).toBe(true);
    expect(coverage(s)).toBeGreaterThan(0);
  });
  it('ends the sortie when fuel runs out', () => {
    const s = createSar(13, 0);
    run(s, (st, dt) => stepSar(st, dt, 0, 0), s.sortie.fuel + 1, 1 / 10);
    expect(s.over).toBe(true);
  });
});

describe('Code room ciphers', () => {
  it('Caesar and Vigenère round-trip', () => {
    expect(caesar('ATTACK AT DAWN', 3)).toBe('DWWDFN DW GDZQ');
    expect(caesar(caesar('HELLO WORLD', 7), -7)).toBe('HELLO WORLD');
    expect(vigenere('ATTACKATDAWN', 'LEMON')).toBe('LXFOPVEFRNHR');
    expect(vigenere(vigenere('SOME TEXT', 'KEY'), 'KEY', -1)).toBe('SOME TEXT');
  });
  it('substitution keeps spaces and decodes uniquely', () => {
    const p = makePuzzles(14);
    const inv = Object.fromEntries(Object.entries(p.sub.sub).map(([a, b]) => [b, a]));
    expect(applySub(p.sub.cipher, inv)).toBe(p.sub.plain);
    expect(Object.entries(p.sub.sub).every(([a, b]) => a !== b)).toBe(true);
  });
  it('every crib puzzle has exactly one clash-free position', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { crib } = makePuzzles(seed);
      const free = Array.from({ length: crib.cipher.length - crib.crib.length + 1 }, (_, i) => clashes(crib.cipher, crib.crib, i).length === 0);
      expect(free.filter(Boolean)).toHaveLength(1);
      expect(free[crib.answer]).toBe(true);
    }
  });
});
