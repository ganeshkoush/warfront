import 'server-only'; // ~100 KB: read on the server, pass components only what they need
import raw from './generated/violence.json';

export type ViolenceKind = 'state' | 'nonstate' | 'onesided';
export interface Range3 {
  best: number;
  low: number;
  high: number;
}
export interface KindRecord extends Range3 {
  count: number;
  years: number;
  first: number | null;
  last: number | null;
  peak: { year: number; best: number } | null;
  shared: number;
  sharedDeaths: Range3;
  actors?: string[];
  actorCount?: number;
  series: [number, number][];
}
export type CountryViolence = Record<ViolenceKind, KindRecord>;
export interface WorldViolenceYear {
  year: number;
  state: Range3 & { n: number };
  nonstate: Range3 & { n: number };
  onesided: Range3 & { n: number };
}

interface ViolenceFile {
  generated: string;
  source: { name: string; version: string; publisher: string; url: string; licence: { name: string; url: string }; citation: string; definitions: Record<ViolenceKind, string> };
  range: [number, number];
  world: WorldViolenceYear[];
  countries: Record<string, CountryViolence>;
}

const data = raw as unknown as ViolenceFile;
export const VIOLENCE_SOURCE = data.source;
export const VIOLENCE_RANGE = data.range;
export const VIOLENCE_GENERATED = data.generated;
export const violenceWorld = () => data.world;
export const violenceFor = (iso3: string): CountryViolence | null => data.countries[iso3] ?? null;

export const KIND_LABEL: Record<ViolenceKind, string> = {
  state: 'State-based conflict',
  nonstate: 'Non-state conflict',
  onesided: 'One-sided violence',
};
/** dark-surface categorical steps, validated with the dataviz script */
export const KIND_COLOR: Record<ViolenceKind, string> = { state: '#3987e5', nonstate: '#d95926', onesided: '#199e70' };
