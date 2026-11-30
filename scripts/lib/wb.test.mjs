import { describe, it, expect } from 'vitest';
import { round, toSeries, latest, valueIn, pctChange, isRealCountry, indicatorMeta, byCountry, cleanOrganizations, INDICATORS } from './wb.mjs';

const rows = [
  { countryiso3code: 'IND', date: '2025', value: 92_100_000_000 },
  { countryiso3code: 'IND', date: '1988', value: 10_000_000_000 },
  { countryiso3code: 'IND', date: '2000', value: null }, // missing year
  { countryiso3code: 'NGA', date: '2025', value: 2_100_000_000 },
  { countryiso3code: '', date: '2025', value: 5 }, // aggregate rows sometimes have no ISO3
  { countryiso3code: 'ATA', date: 'abc', value: 1 }, // malformed year
  { countryiso3code: 'FRA', date: '1980', value: 1 }, // outside range
];

describe('round', () => {
  it('rounds without floating-point noise', () => {
    expect(round(0.1 + 0.2, 2)).toBe(0.3);
    expect(round(92100.04999, 1)).toBe(92100);
    expect(round(2.478930, 2)).toBe(2.48);
  });
});

describe('toSeries', () => {
  const s = toSeries(rows, { scale: 1e-6, digits: 1, from: 1988, to: 2025 });
  it('groups by country, scales and sorts ascending', () => {
    expect(s.get('IND')).toEqual([
      [1988, 10000],
      [2025, 92100],
    ]);
    expect(s.get('NGA')).toEqual([[2025, 2100]]);
  });
  it('drops nulls, blank codes, bad years and out-of-range years — never invents values', () => {
    expect(s.has('')).toBe(false);
    expect(s.has('ATA')).toBe(false);
    expect(s.has('FRA')).toBe(false);
    expect(s.get('IND').some(([y]) => y === 2000)).toBe(false);
  });
  it('handles an empty or missing response', () => {
    expect(toSeries(undefined).size).toBe(0);
    expect(toSeries([]).size).toBe(0);
  });
});

describe('latest / valueIn / pctChange', () => {
  const series = [
    [2015, 100],
    [2024, 150],
    [2025, 160],
  ];
  it('latest returns the last point or null', () => {
    expect(latest(series)).toEqual([2025, 160]);
    expect(latest([])).toBeNull();
    expect(latest(undefined)).toBeNull();
  });
  it('valueIn never interpolates', () => {
    expect(valueIn(series, 2024)).toBe(150);
    expect(valueIn(series, 2020)).toBeNull();
  });
  it('pctChange is null when an end is missing or the base is zero', () => {
    expect(pctChange(series, 2015, 2025)).toBe(60);
    expect(pctChange(series, 2010, 2025)).toBeNull();
    expect(pctChange([[2000, 0], [2001, 5]], 2000, 2001)).toBeNull();
  });
});

describe('isRealCountry', () => {
  it('filters World Bank aggregates', () => {
    expect(isRealCountry({ region: { value: 'Aggregates' } })).toBe(false);
    expect(isRealCountry({ region: { value: 'South Asia' } })).toBe(true);
  });
});

describe('indicatorMeta', () => {
  it('strips the uri from the source organisation and records licence + update date', () => {
    const m = indicatorMeta('armsImports', INDICATORS.armsImports, { name: 'Arms imports', sourceOrganization: 'Arms Transfers Programme, SIPRI, uri: https://x' }, '2026-11-11');
    expect(m.organization).toBe('Arms Transfers Programme, SIPRI');
    expect(m.licence.name).toBe('CC BY 4.0');
    expect(m.lastUpdated).toBe('2026-11-11');
    expect(m.url).toBe('https://data.worldbank.org/indicator/MS.MIL.MPRT.KD');
  });
  it('marks personnel as an estimate', () => {
    expect(indicatorMeta('personnel', INDICATORS.personnel, null, null).estimate).toBe(true);
    expect(indicatorMeta('spendUsd', INDICATORS.spendUsd, null, null).estimate).toBe(false);
  });
});

describe('cleanOrganizations', () => {
  it('splits multi-source text and drops uri/publisher parts', () => {
    const text =
      'World Population Prospects, United Nations (UN), uri: https://population.un.org/wpp/, publisher: UN Population Division;\nEurostat: Demographic Statistics, Eurostat (ESTAT), uri: https://ec.europa.eu/x, publisher: Eurostat;';
    expect(cleanOrganizations(text)).toEqual(['World Population Prospects, United Nations (UN)', 'Eurostat: Demographic Statistics, Eurostat (ESTAT)']);
  });
  it('handles a single source with a trailing comma, and empty input', () => {
    expect(cleanOrganizations('SIPRI Military Expenditure Database, SIPRI, ')).toEqual(['SIPRI Military Expenditure Database, SIPRI']);
    expect(cleanOrganizations(undefined)).toEqual([]);
  });
});

describe('byCountry', () => {
  it('keeps only countries with at least one series', () => {
    const spend = new Map([['IND', [[2025, 1]]]]);
    const pop = new Map([['IND', [[2025, 2]]], ['NGA', [[2025, 3]]]]);
    expect(byCountry({ spendUsd: spend, population: pop }, ['IND', 'NGA', 'XYZ'])).toEqual({
      IND: { spendUsd: [[2025, 1]], population: [[2025, 2]] },
      NGA: { population: [[2025, 3]] },
    });
  });
});
