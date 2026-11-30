'use client';

import { createStore, strArr } from './store';

export interface Progress {
  /** ISO3 codes of country profiles opened */
  countries: string[];
  /** `${domain}/${slug}` of technology entries opened */
  tech: string[];
  /** history era ids viewed */
  eras: string[];
  /** chapter ids entered */
  chapters: string[];
  /** best score per challenge id, 0–1 */
  games: Record<string, number>;
  badges: string[];
  /** ISO3 -> region, so region badges can be computed without loading country data */
  regions: Record<string, string>;
  compared: boolean;
}

export const EMPTY_PROGRESS: Progress = { countries: [], tech: [], eras: [], chapters: [], games: {}, badges: [], regions: {}, compared: false };

const sanitize = (v: unknown): Progress => {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const rec = (x: unknown) =>
    x && typeof x === 'object' ? Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([, val]) => typeof val === 'number' || typeof val === 'string')) : {};
  return {
    countries: strArr(o.countries),
    tech: strArr(o.tech),
    eras: strArr(o.eras),
    chapters: strArr(o.chapters),
    games: rec(o.games) as Record<string, number>,
    badges: strArr(o.badges),
    regions: rec(o.regions) as Record<string, string>,
    compared: o.compared === true,
  };
};

export const progressStore = createStore<Progress>('warfront:progress:v1', EMPTY_PROGRESS, sanitize);

export interface Badge {
  id: string;
  title: string;
  detail: string;
  test: (p: Progress) => boolean;
}

const REGION_LIST = ['Asia', 'Europe', 'Middle East', 'Africa', 'North America', 'South America', 'Oceania'];
const inRegion = (p: Progress, r: string) => p.countries.filter((c) => p.regions[c] === r).length;

export const BADGES: Badge[] = [
  ...REGION_LIST.flatMap((r) => [
    { id: `region:${r}:1`, title: `${r} explorer`, detail: `Open a country profile in ${r}.`, test: (p: Progress) => inRegion(p, r) >= 1 },
    { id: `region:${r}:5`, title: `${r} pathfinder`, detail: `Open five country profiles in ${r}.`, test: (p: Progress) => inRegion(p, r) >= 5 },
  ]),
  { id: 'world:regions', title: 'Seven regions', detail: 'Open a country profile in every region.', test: (p) => REGION_LIST.every((r) => inRegion(p, r) >= 1) },
  { id: 'world:25', title: 'Globetrotter', detail: 'Open 25 country profiles.', test: (p) => p.countries.length >= 25 },
  { id: 'tech:5', title: 'Collector', detail: 'Open five technology entries.', test: (p) => p.tech.length >= 5 },
  { id: 'tech:domains', title: 'All domains', detail: 'Open an entry in air, naval, land and defence technology.', test: (p) => ['air', 'naval', 'land', 'systems'].every((d) => p.tech.some((t) => t.startsWith(d + '/'))) },
  { id: 'tech:25', title: 'Archivist', detail: 'Open 25 technology entries.', test: (p) => p.tech.length >= 25 },
  { id: 'history:all', title: 'Historian', detail: 'View every era of the history timeline.', test: (p) => p.eras.length >= 8 },
  { id: 'games:first', title: 'First challenge', detail: 'Complete any challenge.', test: (p) => Object.keys(p.games).length >= 1 },
  { id: 'games:perfect', title: 'Perfect round', detail: 'Score full marks in a challenge.', test: (p) => Object.values(p.games).some((s) => s >= 1) },
  { id: 'compare:1', title: 'Analyst', detail: 'Compare two or more countries.', test: (p) => p.compared },
];

export const badgeById = (id: string) => BADGES.find((b) => b.id === id);
