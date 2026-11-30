import { describe, it, expect } from 'vitest';
import { parseSpec, findSpec } from './specs';

describe('parseSpec', () => {
  it('reads lengths, speeds and weights with their units', () => {
    expect(parseSpec('15.96 m')).toMatchObject({ n: 15.96, d: 2, unit: 'm', suffix: ' m' });
    expect(parseSpec('2,495 km/h')).toMatchObject({ n: 2495, d: 0, unit: 'km/h' });
    expect(parseSpec('Mach 1.8')).toMatchObject({ n: 1.8, prefix: 'Mach ', unit: 'mach' });
    expect(parseSpec('58.5 t (Mk 1)')).toMatchObject({ n: 58.5, unit: 't', suffix: ' t (Mk 1)' });
    expect(parseSpec('30 kn')).toMatchObject({ n: 30, unit: 'kn' });
  });
  it('keeps qualifiers such as "c." and trailing notes', () => {
    expect(parseSpec('c. 21.2 m')).toMatchObject({ n: 21.2, prefix: 'c. ', unit: 'm' });
    expect(parseSpec('11 m (gun forward)')).toMatchObject({ n: 11, suffix: ' m (gun forward)' });
    expect(parseSpec('Mach 2.25 (at altitude)')).toMatchObject({ n: 2.25, unit: 'mach' });
  });
  it('refuses ranges, alternatives and free text rather than guessing', () => {
    expect(parseSpec('142–144 m (by national variant)')).toBeNull();
    expect(parseSpec('54.5–57.4 t')).toBeNull();
    expect(parseSpec('1 or 2')).toBeNull();
    expect(parseSpec('1 (C) / 2 (D)')).toBeNull();
    expect(parseSpec('Aegis / AN/SPY-1D')).toBeNull();
    expect(parseSpec('Front-mounted engine')).toBeNull();
    expect(parseSpec('Entered service 2015')).toBeNull();
  });
  it('reads plain counts', () => {
    expect(parseSpec('4')).toMatchObject({ n: 4, unit: 'count' });
    expect(parseSpec('3')).toMatchObject({ n: 3, unit: 'count' });
  });
});

describe('findSpec', () => {
  it('matches by label prefix, ignoring variants in brackets', () => {
    const specs = [
      { label: 'Crew', value: '1' },
      { label: 'Length (F-35A)', value: '15.7 m' },
    ];
    expect(findSpec(specs, 'length')?.value).toBe('15.7 m');
    expect(findSpec(specs, 'wingspan')).toBeUndefined();
  });
});
