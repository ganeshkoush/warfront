import { TECH } from './tech';
import { ERAS } from './history';
import { BY_ISO3 } from './world';
import type { TechEntry } from '@/lib/types';

/** Extra names used for a country in tech entries and the timeline (predecessor states, short forms). */
const EXTRA_NAMES: Record<string, string[]> = {
  RUS: ['Soviet Union', 'Soviet'],
  DEU: ['West Germany', 'Prussia', 'Prussian'],
  GBR: ['Britain', 'British', 'English'],
  USA: ['US', 'American'],
  CHN: ['Chinese', 'Song dynasty'],
  JPN: ['Japanese'],
  FRA: ['French'],
  IND: ['Indian'],
  KOR: ['South Korean'],
  EGY: ['Egyptian'],
  ISR: ['Israeli'],
};

/** Predecessor or historical names used for `country` in tech entries. */
const TECH_NAMES: Record<string, string[]> = { RUS: ['Soviet Union'], DEU: ['West Germany'] };

export const namesFor = (iso3: string) => [BY_ISO3[iso3]?.name, ...(EXTRA_NAMES[iso3] ?? [])].filter(Boolean) as string[];

/** Library entries whose country of origin includes this country (multinational programmes count for each partner). */
export function techFor(iso3: string): TechEntry[] {
  const names = new Set([BY_ISO3[iso3]?.name, ...(TECH_NAMES[iso3] ?? [])]);
  return TECH.filter((t) => t.country.split(/\s*\/\s*/).some((c) => names.has(c))).sort((a, b) => b.year - a.year);
}

/** Timeline events that mention the country (or a predecessor state) by name. */
export function eventsFor(iso3: string) {
  const names = namesFor(iso3).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!names.length) return [];
  const re = new RegExp(`\\b(${names.join('|')})\\b`);
  return ERAS.flatMap((era) => era.events.filter((e) => re.test(e.title) || re.test(e.text)).map((e) => ({ ...e, era })));
}
