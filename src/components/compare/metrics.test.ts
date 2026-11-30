import { describe, it, expect } from 'vitest';
import { percentiles } from './metrics';

describe('percentiles', () => {
  it('ranks by the share of countries with a lower value', () => {
    const p = percentiles(
      new Map([
        ['A', 10],
        ['B', 20],
        ['C', 30],
        ['D', 40],
        ['E', 50],
      ]),
    );
    expect(p.get('A')).toBe(0);
    expect(p.get('C')).toBe(50);
    expect(p.get('E')).toBe(100);
  });
  it('gives ties the same rank', () => {
    const p = percentiles(
      new Map([
        ['A', 5],
        ['B', 5],
        ['C', 9],
      ]),
    );
    expect(p.get('A')).toBe(p.get('B'));
    expect(p.get('C')).toBe(100);
  });
  it('handles a single country', () => {
    expect(percentiles(new Map([['A', 1]])).get('A')).toBe(100);
  });
});
