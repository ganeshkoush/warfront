import { describe, expect, it } from 'vitest';
import { mergeProgress } from './progress';

describe('mergeProgress (account sync)', () => {
  it('keeps everything from both copies and the best score per game', () => {
    const local = { countries: ['FRA'], tech: ['air/f-22-raptor'], games: { radar: 0.4, order: 1 }, badges: ['tech:5'], regions: { FRA: 'Europe' } };
    const remote = { countries: ['JPN', 'FRA'], games: { radar: 0.9 }, badges: ['world:25'], regions: { JPN: 'Asia' }, compared: true };
    const m = mergeProgress(local, remote);
    expect(m.countries).toEqual(['FRA', 'JPN']);
    expect(m.tech).toEqual(['air/f-22-raptor']);
    expect(m.games).toEqual({ radar: 0.9, order: 1 });
    expect(m.badges).toEqual(['tech:5', 'world:25']);
    expect(m.regions).toEqual({ JPN: 'Asia', FRA: 'Europe' });
    expect(m.compared).toBe(true);
  });

  it('ignores malformed data from the server', () => {
    const m = mergeProgress({ countries: ['FRA'] }, { countries: 'not-a-list', games: { x: 'high' } });
    expect(m.countries).toEqual(['FRA']);
    expect(m.games).toEqual({});
  });
});
