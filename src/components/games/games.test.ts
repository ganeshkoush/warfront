import { describe, it, expect } from 'vitest';
import { mulberry32, seedOf, shuffle, todayKey } from './rng';
import { simulate, vacuumRange } from './physics';

describe('seeded random numbers', () => {
  it('repeats exactly for the same seed', () => {
    const a = mulberry32(seedOf('2026-11-30'));
    const b = mulberry32(seedOf('2026-11-30'));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('differs between days', () => {
    expect(mulberry32(seedOf('2026-11-30'))()).not.toBe(mulberry32(seedOf('2026-12-01'))());
  });
  it('shuffles without losing items', () => {
    const s = shuffle(mulberry32(1), [1, 2, 3, 4, 5]);
    expect([...s].sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('formats the local date', () => {
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('projectile simulator', () => {
  it('matches the closed-form range when there is no air', () => {
    const f = simulate({ angle: 45, speed: 30, gravity: 9.81, wind: 0, drag: false });
    expect(f.range).toBeCloseTo(vacuumRange(30, 45, 9.81), 0);
  });
  it('flies shorter with air resistance', () => {
    const vac = simulate({ angle: 45, speed: 60, gravity: 9.81, wind: 0, drag: false });
    const air = simulate({ angle: 45, speed: 60, gravity: 9.81, wind: 0, drag: true });
    expect(air.range).toBeLessThan(vac.range);
  });
  it('with drag, the best angle is below 45°', () => {
    const r = (a: number) => simulate({ angle: a, speed: 80, gravity: 9.81, wind: 0, drag: true }).range;
    expect(r(38)).toBeGreaterThan(r(45));
  });
  it('a tailwind carries further than a headwind', () => {
    const r = (w: number) => simulate({ angle: 40, speed: 50, gravity: 9.81, wind: w, drag: true }).range;
    expect(r(10)).toBeGreaterThan(r(-10));
  });
  it('lower gravity flies further', () => {
    const r = (g: number) => simulate({ angle: 45, speed: 20, gravity: g, wind: 0, drag: false }).range;
    expect(r(1.62)).toBeGreaterThan(r(9.81));
  });
});
