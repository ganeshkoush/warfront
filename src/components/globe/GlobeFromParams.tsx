'use client';

import { useSearchParams } from 'next/navigation';
import { Globe, type GlobeCountry } from './Globe';

/** Reads ?focus=ISO3 so other pages can deep-link to a country on the globe. */
export function GlobeFromParams({ countries }: { countries: GlobeCountry[] }) {
  const focus = useSearchParams().get('focus')?.toUpperCase();
  const initial = focus && countries.some((c) => c.iso3 === focus) ? focus : undefined;
  return <Globe key={initial ?? 'none'} countries={countries} initial={initial} />;
}
