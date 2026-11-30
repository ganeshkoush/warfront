import 'server-only';
import { WORLD_COUNTRIES, REGIONS, availability } from './world';
import { SIPRI_ESTIMATE } from './countries';
import { countrySeries, latestPoint, INDICATOR_META, type IndicatorKey } from './indicators';

/** A latest-year figure: value + year. */
export interface Fig {
  v: number;
  y: number;
}

/** Slim, client-safe record for the 3D globe, its profile cards and the compare tool. */
export interface AtlasCountry {
  iso3: string;
  iso2: string;
  /** ISO numeric code — matches the world-atlas map shapes */
  ccn3: string | null;
  slug: string;
  name: string;
  region: string;
  latlng: [number, number];
  availability: 'profile' | 'statistics' | 'limited';
  /** Military expenditure, US$ (current) */
  spend: (Fig & { est: boolean }) | null;
  /** % of GDP */
  gdp: Fig | null;
  /** Armed forces personnel (IISS estimate) */
  personnel: Fig | null;
  /** Arms imports / exports, SIPRI TIV millions */
  imports: Fig | null;
  exports: Fig | null;
  population: Fig | null;
}

const last = (iso3: string, k: IndicatorKey, scale = 1): Fig | null => {
  const p = latestPoint(countrySeries(iso3, k));
  return p ? { y: p[0], v: p[1] * scale } : null;
};

export function atlasCountries(): AtlasCountry[] {
  return WORLD_COUNTRIES.map((c) => {
    const spend = last(c.iso3, 'spendUsd', 1e6);
    return {
      iso3: c.iso3,
      iso2: c.iso2,
      ccn3: c.ccn3,
      slug: c.slug,
      name: c.name,
      region: c.region,
      latlng: c.latlng,
      availability: availability(c.iso3),
      spend: spend ? { ...spend, est: SIPRI_ESTIMATE.has(c.iso3) } : null,
      gdp: last(c.iso3, 'spendGdp'),
      personnel: last(c.iso3, 'personnel'),
      imports: last(c.iso3, 'armsImports'),
      exports: last(c.iso3, 'armsExports'),
      population: last(c.iso3, 'population'),
    };
  });
}

/**
 * Globe tour stops: the largest military spender in each region (latest published figure),
 * ordered west to east. Chosen by the data, not by hand.
 */
export function regionalLeaders(all: AtlasCountry[]): AtlasCountry[] {
  const order = ['North America', 'South America', 'Europe', 'Africa', 'Middle East', 'Asia', 'Oceania'];
  return order
    .filter((r) => (REGIONS as readonly string[]).includes(r))
    .map((r) => all.filter((c) => c.region === r && c.spend).sort((a, b) => b.spend!.v - a.spend!.v)[0])
    .filter(Boolean);
}

/** Short source line for a metric, with licence (used under every figure on cards). */
export function atlasSources() {
  const s = (k: IndicatorKey) => {
    const m = INDICATOR_META[k];
    const org = m.organization.match(/\(([A-Z]+)\)/)?.[1] ?? (k === 'personnel' ? 'IISS' : k === 'population' ? 'UN' : m.organization.split(',')[0]);
    return { org, url: m.url, licence: m.licence.name, licenceUrl: m.licence.url, updated: m.lastUpdated };
  };
  return { spend: s('spendUsd'), gdp: s('spendGdp'), personnel: s('personnel'), imports: s('armsImports'), exports: s('armsExports'), population: s('population') };
}
export type AtlasSources = ReturnType<typeof atlasSources>;
