import { WORLD_COUNTRIES, availability } from './world';
import { COUNTRIES, SIPRI_ESTIMATE } from './countries';
import type { GlobeCountry } from '@/components/globe/Globe';

/** Slim per-country records for the client globe and comparison tool. */
export function globeCountries(): GlobeCountry[] {
  return WORLD_COUNTRIES.map((c) => {
    const s = COUNTRIES[c.iso3];
    return {
      iso3: c.iso3,
      iso2: c.iso2,
      ccn3: c.ccn3,
      slug: c.slug,
      name: c.name,
      capital: c.capital.join(', '),
      region: c.region,
      latlng: c.latlng,
      area: c.area,
      availability: availability(c.iso3),
      status: c.status,
      spend: s?.spendUsd ? { v: s.spendUsd.value, y: s.spendUsd.year, est: SIPRI_ESTIMATE.has(c.iso3) } : null,
      gdp: s?.spendGdp ? { v: s.spendGdp.value, y: s.spendGdp.year } : null,
      personnel: s?.personnel ? { v: s.personnel.value, y: s.personnel.year } : null,
    };
  });
}
