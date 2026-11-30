import raw from './countries.generated.json';
import worldRaw from './world.generated.json';
import type { CountryData } from '@/lib/types';

interface Generated {
  generated: string;
  wbLastUpdated: string;
  world: {
    spendUsd: { v: number; y: number };
    spendGdp: { v: number; y: number };
    personnel: { v: number; y: number };
    /** [year, US$ millions] */
    trend: [number, number][];
  };
  numToA3: Record<string, string>;
  countries: Record<string, CountryData>;
}

const data = raw as unknown as Generated;

export const COUNTRIES = data.countries;
export const NUM_TO_A3 = data.numToA3;
export const WORLD = data.world;
export const DATA_META = { generated: data.generated, wbLastUpdated: data.wbLastUpdated };

/** SIPRI labels figures for these states as estimates in its database. */
export const SIPRI_ESTIMATE = new Set(['CHN', 'RUS', 'SAU']);

export const rankedBySpend = (): CountryData[] =>
  Object.values(COUNTRIES)
    .filter((c) => c.spendUsd)
    .sort((a, b) => b.spendUsd!.value - a.spendUsd!.value);

export type Metric = 'spendUsd' | 'spendGdp' | 'personnel';

/** Rank (1 = highest) among all countries that report this metric, using each country's latest available year. */
export function rankOf(iso3: string, metric: Metric): { rank: number; of: number } | null {
  const rows = Object.values(COUNTRIES)
    .filter((c) => c[metric])
    .sort((a, b) => b[metric]!.value - a[metric]!.value);
  const i = rows.findIndex((c) => c.iso3 === iso3);
  return i < 0 ? null : { rank: i + 1, of: rows.length };
}

export const regionPeers = (region: string) =>
  Object.values(COUNTRIES)
    .filter((c) => c.region === region && c.spendUsd)
    .sort((a, b) => b.spendUsd!.value - a.spendUsd!.value);

/** Latest year present in the expenditure series — older figures are flagged as such in the UI. */
export const LATEST_YEAR = Math.max(...Object.values(COUNTRIES).map((c) => c.spendUsd?.year ?? 0));

/** Names used for `country` in tech entries, so country pages can list related equipment. */
export const TECH_COUNTRY_ALIASES: Record<string, string[]> = {
  USA: ['United States'],
  GBR: ['United Kingdom'],
  RUS: ['Russia'],
  KOR: ['South Korea'],
  TUR: ['Türkiye'],
  FRA: ['France'],
  DEU: ['Germany'],
  ITA: ['Italy'],
  NLD: ['Netherlands'],
  SWE: ['Sweden'],
  IND: ['India'],
  CHN: ['China'],
  ISR: ['Israel'],
};

const SLUGS: Record<string, string> = Object.fromEntries(
  (worldRaw as { countries: { iso3: string; slug: string }[] }).countries.map((c) => [c.iso3, c.slug]),
);
export const countryHref = (iso3: string) => (SLUGS[iso3] ? `/countries/${SLUGS[iso3]}` : '/countries');
