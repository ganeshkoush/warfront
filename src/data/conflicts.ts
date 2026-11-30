import 'server-only'; // ~80 KB: read on the server, pass components only what they need
import raw from './generated/conflicts.json';

export type ConflictType = 'extrasystemic' | 'interstate' | 'intrastate' | 'internationalized';

export interface ConflictEntry {
  id: number;
  sideA: string;
  sideB: string;
  /** most frequent type across its active years */
  type: ConflictType;
  /** every type it had, most frequent first (types can change between years) */
  types: ConflictType[];
  /** 1 territory, 2 government, 3 both */
  incompatibility: number;
  territory: string | null;
  from: number;
  to: number;
  /** active years in the dataset */
  years: number;
  /** reached 1,000+ battle-related deaths in at least one year */
  war: boolean;
}
export interface CountryConflicts {
  activeYears: number;
  firstYear: number;
  lastYear: number;
  conflicts: ConflictEntry[];
}
export interface WorldConflictYear {
  year: number;
  total: number;
  wars: number;
  extrasystemic: number;
  interstate: number;
  intrastate: number;
  internationalized: number;
}

interface ConflictsFile {
  generated: string;
  source: { name: string; version: string; publisher: string; url: string; file: string; fileUpdated: string | null; licence: { name: string; url: string }; citation: string; definition: string };
  range: [number, number];
  historicalLocations: string[];
  world: WorldConflictYear[];
  countries: Record<string, CountryConflicts>;
}

const data = raw as unknown as ConflictsFile;
export const CONFLICTS_SOURCE = data.source;
export const CONFLICTS_RANGE = data.range;
export const CONFLICTS_GENERATED = data.generated;
export const CONFLICTS_HISTORICAL = data.historicalLocations;
export const conflictWorld = () => data.world;
export const conflictsFor = (iso3: string): CountryConflicts | null => data.countries[iso3] ?? null;
export const conflictCountryCount = () => Object.keys(data.countries).length;

export const TYPE_LABEL: Record<ConflictType, string> = {
  extrasystemic: 'Extrasystemic (colonial)',
  interstate: 'Interstate',
  intrastate: 'Intrastate',
  internationalized: 'Internationalized intrastate',
};
export const INCOMPATIBILITY = ['', 'Territory', 'Government', 'Government and territory'];
