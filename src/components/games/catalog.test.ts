import { describe, expect, it } from 'vitest';
import { GAMES, gameByN } from './catalog';

describe('game briefings', () => {
  it('every game has a goal, steps, controls and scoring', () => {
    for (const g of GAMES) {
      expect(g.how.goal.length, g.id).toBeGreaterThan(10);
      expect(g.how.steps.length, g.id).toBeGreaterThanOrEqual(2);
      expect(g.how.controls.length, g.id).toBeGreaterThanOrEqual(1);
      expect(g.how.scoring.length, g.id).toBeGreaterThan(10);
      expect(g.how.minutes, g.id).toBeGreaterThan(0);
    }
  });

  it('numbers are unique, so the in-game help finds the right game', () => {
    const ns = GAMES.map((g) => g.n);
    expect(new Set(ns).size).toBe(ns.length);
    expect(gameByN('09')?.id).toBe('refuel');
  });
});
