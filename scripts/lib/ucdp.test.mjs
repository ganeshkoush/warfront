import { describe, it, expect } from 'vitest';
import zlib from 'node:zlib';
import { normalizeName, buildNameIndex, resolveLocation, toRecords, worldSeries, byCountry } from './ucdp.mjs';
import { unzip, parseCsv } from './unzip.mjs';

const idx = buildNameIndex([
  { iso3: 'MMR', name: 'Myanmar', official: 'Republic of the Union of Myanmar' },
  { iso3: 'IND', name: 'India', official: 'Republic of India' },
  { iso3: 'PAK', name: 'Pakistan', official: 'Islamic Republic of Pakistan' },
  { iso3: 'RUS', name: 'Russia', official: 'Russian Federation' },
]);

describe('location names', () => {
  it('drops former names and punctuation', () => {
    expect(normalizeName('Myanmar (Burma)')).toBe('myanmar');
    expect(normalizeName('Côte d’Ivoire')).toBe('cote divoire');
  });
  it('resolves via our names, then UCDP aliases', () => {
    expect(resolveLocation('Myanmar (Burma)', idx)).toBe('MMR');
    expect(resolveLocation('Russia (Soviet Union)', idx)).toBe('RUS');
    expect(resolveLocation('DR Congo (Zaire)', idx)).toBe('COD');
  });
  it('never guesses a successor for historical states', () => {
    expect(resolveLocation('South Vietnam', idx)).toBeNull();
    expect(resolveLocation('Hyderabad', idx)).toBeNull();
    expect(resolveLocation('Atlantis', idx)).toBeUndefined();
  });
});

const csv = [
  'conflict_id,location,side_a,side_b,incompatibility,territory_name,year,intensity_level,type_of_conflict',
  '1,"India, Pakistan",Government of India,Government of Pakistan,1,Kashmir,1965,2,2',
  '1,"India, Pakistan",Government of India,Government of Pakistan,1,Kashmir,1971,2,2',
  '2,India,Government of India,Group X,2,,1990,1,3',
  '3,South Vietnam,Government of South Vietnam,Group Y,2,,1960,2,3',
  '4,Atlantis,Government of Atlantis,Group Z,2,,1970,1,3',
  '2,India,Government of India,Group X,2,,1991,1,4',
  '2,India,Government of India,Group X,2,,1992,1,4',
].join('\n');

describe('aggregation', () => {
  const recs = toRecords(parseCsv(csv));
  it('parses records, splitting multi-country locations', () => {
    expect(recs[0].locations).toEqual(['India', 'Pakistan']);
    expect(recs[0].type).toBe('interstate');
    expect(recs[2].type).toBe('intrastate');
  });
  it('counts active conflicts per year by type and intensity', () => {
    const w = worldSeries(recs);
    expect(w.find((y) => y.year === 1965)).toMatchObject({ total: 1, wars: 1, interstate: 1 });
    expect(w.find((y) => y.year === 1990)).toMatchObject({ total: 1, wars: 0, intrastate: 1 });
  });
  it('builds per-country records and reports historical and unknown locations', () => {
    const { countries, historical, unknown } = byCountry(recs, idx);
    expect(countries.IND).toMatchObject({ activeYears: 5, firstYear: 1965, lastYear: 1992 });
    expect(countries.IND.conflicts.find((c) => c.id === 1)).toMatchObject({ from: 1965, to: 1971, years: 2, war: true });
    expect(countries.PAK.activeYears).toBe(2);
    // conflict 2 was intrastate for one year and internationalized for two: most frequent first
    expect(countries.IND.conflicts.find((c) => c.id === 2)).toMatchObject({ type: 'internationalized', types: ['internationalized', 'intrastate'] });
    expect(historical).toEqual(['South Vietnam']);
    expect(unknown).toEqual(['Atlantis']);
  });
});

describe('unzip', () => {
  it('reads a deflated member via the central directory', () => {
    // Build a one-file ZIP in memory.
    const name = Buffer.from('a.csv');
    const data = Buffer.from('x,y\n1,2\n');
    const comp = zlib.deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(0, 42);
    const cdOffset = local.length + name.length + comp.length;
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(1, 8);
    end.writeUInt16LE(1, 10);
    end.writeUInt32LE(central.length + name.length, 12);
    end.writeUInt32LE(cdOffset, 16);
    const zip = Buffer.concat([local, name, comp, central, name, end]);
    const files = unzip(zip);
    expect(files).toHaveLength(1);
    expect(files[0].name).toBe('a.csv');
    expect(parseCsv(files[0].data.toString())).toEqual([
      ['x', 'y'],
      ['1', '2'],
    ]);
  });
});
