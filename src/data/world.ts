import raw from './world.generated.json';
import { COUNTRIES, DATA_META } from './countries';
import { PROFILES } from './profiles';
import type { CountryData, CountryProfile } from '@/lib/types';

export const REGIONS = ['Asia', 'Europe', 'Middle East', 'Africa', 'North America', 'South America', 'Oceania'] as const;
export type Region = (typeof REGIONS)[number];

export interface WorldCountry {
  iso3: string;
  iso2: string;
  ccn3: string | null;
  slug: string;
  name: string;
  official: string;
  capital: string[];
  region: Region;
  subregion: string;
  latlng: [number, number];
  area: number;
  landlocked: boolean;
  borders: string[];
  /** null for UN member states; otherwise a short neutral status note */
  status: string | null;
}

/**
 * How much WARFRONT can say about a country:
 * - `profile` — sourced statistics and an editorial overview
 * - `statistics` — sourced statistics only
 * - `limited` — the datasets used here publish no military figures for it (often small states, some with no standing military)
 */
export type Availability = 'profile' | 'statistics' | 'limited';

const doc = raw as unknown as { generated: string; source: { dataset: string; license: string; flags: string }; countries: WorldCountry[] };

export const WORLD_COUNTRIES = doc.countries;
export const WORLD_META = { generated: doc.generated, ...doc.source };

export const BY_ISO3: Record<string, WorldCountry> = Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.iso3, c]));
export const BY_SLUG: Record<string, WorldCountry> = Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.slug, c]));
export const BY_CCN3: Record<string, WorldCountry> = Object.fromEntries(
  WORLD_COUNTRIES.filter((c) => c.ccn3).map((c) => [c.ccn3!, c]),
);

export const statsFor = (iso3: string): CountryData | undefined => COUNTRIES[iso3];
export const profileFor = (iso3: string): CountryProfile | undefined => PROFILES[iso3];

export function availability(iso3: string): Availability {
  if (PROFILES[iso3]) return 'profile';
  const s = COUNTRIES[iso3];
  return s && (s.spendUsd || s.spendGdp || s.personnel) ? 'statistics' : 'limited';
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  profile: 'Statistics + editorial profile',
  statistics: 'Sourced statistics only',
  limited: 'Limited public data',
};

export const countryPath = (iso3: string) => {
  const c = BY_ISO3[iso3];
  return c ? `/countries/${c.slug}` : '/countries';
};

export const flagSrc = (iso2: string) => `/flags/${iso2}.svg`;

export const byRegion = (r: Region) => WORLD_COUNTRIES.filter((c) => c.region === r);

/** Date the reference data on this site was last pulled from its sources. */
export const VERIFIED = DATA_META.generated;
