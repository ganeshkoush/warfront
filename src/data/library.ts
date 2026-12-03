import 'server-only'; // the full library grows large — never send it to the browser
import type { TechEntry, Source } from '@/lib/types';
import full from './generated/library.json';

/**
 * Full library entries — exactly what the WARFRONT API returns for /api/equipment/{slug} (exported by
 * backend/export.py), so a page built from this file shows the same data as the API.
 */
export interface Dated {
  value: string;
  asOf: string;
  ref?: number;
  estimate?: boolean;
}
export interface LibSpec {
  label: string;
  value: string;
  estimate?: boolean;
  refs?: number[];
  asOf?: string;
  note?: string;
}
export interface LibSource extends Source {
  read?: string;
  kind?: 'official' | 'reference' | 'museum' | 'wikipedia' | 'news';
}
export interface LibOperator {
  iso3: string;
  country?: string;
  slug?: string;
  service?: string;
  role: 'primary' | 'operator' | 'former';
  years?: string;
  ordered?: Dated;
  inService?: Dated;
  notes?: string;
}
export interface LibImage {
  key: string;
  isPrimary: boolean;
  alt?: string;
  credit?: string;
  license?: string;
  licenseUrl?: string;
  page?: string;
  title?: string;
  creditLine?: string;
}
export interface LibShip {
  name: string;
  pennant?: string;
  flight?: string;
  isLead?: boolean;
  laidDown?: string;
  launched?: string;
  commissioned?: string;
  fate?: 'building' | 'active' | 'reserve' | 'decommissioned' | 'lost' | 'museum';
  homeportRegion?: string;
  note?: string;
}
export interface LibraryEntry extends Omit<TechEntry, 'specs' | 'sources'> {
  specs: LibSpec[];
  sources: LibSource[];
  designation?: string;
  nickname?: string;
  subcategory?: string;
  status?: string;
  role?: string;
  firstFlight?: string;
  enteredService?: string;
  retired?: string;
  lastVerified?: string;
  description?: string[];
  armamentTypes?: string[];
  sensors?: string[];
  builders?: string[];
  treatyContext?: string[];
  operatorsNote?: string;
  origin: string[];
  coDevelopers: string[];
  quantities: { kind: 'number_built' | 'number_planned' | 'unit_cost'; value: string; asOf: string; sourceRef?: number; estimate?: boolean; label?: string }[];
  operators: LibOperator[];
  variants: { name: string; years?: string; note: string; iso3?: string }[];
  milestones: { date: string; text: string }[];
  combatHistory: { conflict: string; years: string; summary: string; refs?: number[] }[];
  ships: LibShip[];
  images: LibImage[];
  links: { slug: string; name: string; domain: TechEntry['domain']; kind: 'related' | 'platform' }[];
}

const ITEMS = full.items as unknown as LibraryEntry[];
const BY_SLUG = new Map(ITEMS.map((e) => [e.slug, e]));

export const LIBRARY_GENERATED = full.generated;
export const libraryEntry = (slug: string) => BY_SLUG.get(slug);

export interface OperatedItem {
  slug: string;
  name: string;
  domain: TechEntry['domain'];
  category: string;
  year: number;
  role: LibOperator['role'];
  notes?: string;
  image: string;
}

/** Library entries that list this country as an operator (country page "What it operates"), newest first. */
export function operatedBy(iso3: string): OperatedItem[] {
  return ITEMS.flatMap((e) =>
    e.operators
      .filter((o) => o.iso3 === iso3)
      .slice(0, 1)
      .map((o) => ({ slug: e.slug, name: e.name, domain: e.domain, category: e.category, year: e.year, role: o.role, notes: o.notes, image: e.image })),
  ).sort((a, b) => b.year - a.year);
}
