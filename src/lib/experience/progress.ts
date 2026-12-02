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
    games: Object.fromEntries(Object.entries(rec(o.games)).filter(([, val]) => typeof val === 'number' && Number.isFinite(val))) as Record<string, number>,
    badges: strArr(o.badges),
    regions: rec(o.regions) as Record<string, string>,
    compared: o.compared === true,
  };
};

export const progressStore = createStore<Progress>('warfront:progress:v1', EMPTY_PROGRESS, sanitize);

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

/** Combine two copies of progress (this browser + the account) without losing anything: lists are united, best scores kept. */
export function mergeProgress(a: unknown, b: unknown): Progress {
  const x = sanitize(a);
  const y = sanitize(b);
  const games: Record<string, number> = { ...x.games };
  for (const [k, v] of Object.entries(y.games)) games[k] = Math.max(games[k] ?? 0, v);
  return {
    countries: union(x.countries, y.countries),
    tech: union(x.tech, y.tech),
    eras: union(x.eras, y.eras),
    chapters: union(x.chapters, y.chapters),
    games,
    badges: union(x.badges, y.badges),
    regions: { ...y.regions, ...x.regions },
    compared: x.compared || y.compared,
  };
}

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
  { id: 'sim:radar', title: 'Scope reader', detail: 'Classify at least 6 of 8 radar contacts correctly.', test: (p) => (p.games['radar'] ?? 0) >= 0.75 },
  { id: 'sim:deck', title: 'Flight deck', detail: 'Complete a round of Carrier Deck Control.', test: (p) => p.games['deck'] !== undefined },
  { id: 'sim:physics', title: 'Ballistic curve', detail: 'Land the probe in every zone of the Projectile Lab.', test: (p) => (p.games['physics'] ?? 0) >= 1 },
  { id: 'sim:britain', title: 'Filter room', detail: 'Play the Battle of Britain scenario to the end.', test: (p) => p.games['britain'] !== undefined },
  {
    id: 'sim:all',
    title: 'Full simulator',
    detail: 'Play all thirteen simulations.',
    test: (p) => ['radar', 'silhouette2', 'physics', 'deck', 'order', 'place', 'britain', 'airlift', 'refuel', 'landing', 'sonar', 'sar', 'cipher'].every((g) => p.games[g] !== undefined),
  },
  { id: 'sim:airlift', title: 'Air bridge', detail: 'Keep Berlin supplied on all five days of the airlift.', test: (p) => (p.games['airlift'] ?? 0) >= 1 },
  { id: 'sim:refuel', title: 'Plugged in', detail: 'Fill up on all four refuelling levels.', test: (p) => (p.games['refuel'] ?? 0) >= 1 },
  { id: 'sim:landing', title: 'OK pass', detail: 'Score at least 16 of 20 landing points.', test: (p) => (p.games['landing'] ?? 0) >= 0.8 },
  { id: 'sim:sonar', title: 'Golden ears', detail: 'Classify at least 7 of 8 sonar contacts.', test: (p) => (p.games['sonar'] ?? 0) >= 0.875 },
  { id: 'sim:sar', title: 'Winchman', detail: 'Rescue every survivor across the three sorties.', test: (p) => (p.games['sar'] ?? 0) >= 1 },
  { id: 'sim:cipher', title: 'Codebreaker', detail: 'Break all four rooms of the Code Room.', test: (p) => (p.games['cipher'] ?? 0) >= 1 },
  { id: 'daily:3', title: 'Regular', detail: 'Complete three daily challenges.', test: (p) => Object.keys(p.games).filter((k) => k.startsWith('daily:')).length >= 3 },
];

export const badgeById = (id: string) => BADGES.find((b) => b.id === id);
