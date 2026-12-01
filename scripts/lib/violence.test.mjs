import { describe, it, expect } from 'vitest';
import { rowsOf, worldByYear, countryRecords } from './violence.mjs';
import { buildNameIndex } from './ucdp.mjs';

const idx = buildNameIndex([
  { name: 'Iraq', official: 'Republic of Iraq', iso3: 'IRQ' },
  { name: 'Syria', official: 'Syrian Arab Republic', iso3: 'SYR' },
  { name: 'Haiti', official: 'Republic of Haiti', iso3: 'HTI' },
]);

const ns = rowsOf('nonstate', [
  ['conflict_id', 'year', 'location', 'best_fatality_estimate', 'low_fatality_estimate', 'high_fatality_estimate'],
  ['1', '2007', 'Iraq', '25', '25', '30'],
  ['1', '2008', 'Iraq', '40', '30', '60'],
  ['2', '2014', 'Iraq, Syria', '500', '400', '700'],
]);
const os = rowsOf('onesided', [
  ['conflict_id', 'year', 'location', 'best_fatality_estimate', 'low_fatality_estimate', 'high_fatality_estimate', 'actor_name'],
  ['9', '1991', 'Haiti', '70', '70', '296', 'Government of Haiti'],
]);
const st = rowsOf('state', [
  ['conflict_id', 'year', 'location_inc', 'bd_best', 'bd_low', 'bd_high'],
  ['205', '1990', 'Iraq', '31', '31', '335'],
]);

describe('UCDP organised violence', () => {
  it('sums world totals per year and kind, keeping the ranges', () => {
    const w = worldByYear([...ns, ...os, ...st]);
    const y2014 = w.find((y) => y.year === 2014);
    expect(y2014.nonstate).toEqual({ n: 1, best: 500, low: 400, high: 700 });
    expect(w.find((y) => y.year === 1991).onesided.high).toBe(296);
  });
  it('attributes single-country rows and counts multi-country rows as shared, without splitting deaths', () => {
    const { countries, unknown } = countryRecords([...ns, ...os, ...st], idx);
    expect(unknown).toEqual([]);
    expect(countries.IRQ.nonstate).toMatchObject({ count: 1, years: 2, best: 65, low: 55, high: 90, shared: 1, first: 2007, last: 2008 });
    expect(countries.SYR.nonstate).toMatchObject({ count: 0, best: 0, shared: 1, sharedDeaths: { best: 500, low: 400, high: 700 } });
    expect(countries.HTI.onesided).toMatchObject({ actorCount: 1, actors: ['Government of Haiti'], best: 70 });
    expect(countries.IRQ.state.peak).toEqual({ year: 1990, best: 31 });
  });
  it('reports unknown location names', () => {
    const { unknown } = countryRecords(rowsOf('nonstate', [['conflict_id', 'year', 'location', 'best_fatality_estimate', 'low_fatality_estimate', 'high_fatality_estimate'], ['3', '2000', 'Atlantis', '1', '1', '1']]), idx);
    expect(unknown).toEqual(['Atlantis']);
  });
});
