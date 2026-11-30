import 'server-only';
import { TECH } from './tech';
import { parseSpec, findSpec, type ParsedSpec } from '@/lib/specs';

/** One published figure: the text as written, plus the parsed number when it can be read safely. */
export interface SpecFig {
  label: string;
  raw: string;
  parsed: ParsedSpec | null;
  estimate: boolean;
}

export interface ShowEntry {
  slug: string;
  name: string;
  country: string;
  category: string;
  href: string;
  /** Source titles, e.g. "Wikipedia — HAL Tejas" */
  sources: { label: string; url: string }[];
  figs: Record<string, SpecFig | null>;
}

function entry(slug: string, labels: string[]): ShowEntry | null {
  const t = TECH.find((x) => x.slug === slug);
  if (!t) return null;
  const figs: Record<string, SpecFig | null> = {};
  for (const l of labels) {
    const s = findSpec(t.specs, l);
    figs[l] = s ? { label: s.label, raw: s.value, parsed: parseSpec(s.value), estimate: Boolean(s.estimate) } : null;
  }
  return { slug, name: t.name, country: t.country, category: t.category, href: `/technology/${t.domain}/${t.slug}`, sources: t.sources, figs };
}
const pick = (slugs: string[], labels: string[]) => slugs.map((s) => entry(s, labels)).filter((e): e is ShowEntry => e !== null);

/** Fighters from seven countries, for the figures beside the (generic) 3D jet. */
export const airShowcase = () =>
  pick(['hal-tejas', 'saab-jas-39-gripen', 'kai-kf-21-boramae', 'mitsubishi-f-2', 'jf-17-thunder', 'eurofighter-typhoon', 'sukhoi-su-57'], ['Max speed', 'Length', 'Wingspan', 'Crew']);

export type HullKind = 'submarine' | 'surface' | 'flattop';

/** Ships with a published length, smallest to largest, from nine countries. Silhouettes are schematic. */
export function navalLineup() {
  const kinds: Record<string, HullKind> = {
    'type-212-submarine': 'submarine',
    'valour-class': 'surface',
    'hobart-class': 'surface',
    'kolkata-class': 'surface',
    'type-055-destroyer': 'surface',
    'izumo-class': 'flattop',
    'ins-vikrant': 'flattop',
    'queen-elizabeth-class': 'flattop',
    'gerald-r-ford-class': 'flattop',
  };
  return pick(Object.keys(kinds), ['Length', 'Displacement', 'Speed'])
    .filter((e) => e.figs.Length?.parsed?.unit === 'm')
    .map((e) => ({ ...e, kind: kinds[e.slug], length: e.figs.Length!.parsed!.n }))
    .sort((a, b) => a.length - b.length);
}
export type NavalShip = ReturnType<typeof navalLineup>[number];

/** Main battle tanks from seven countries, for the figures beside the (generic) cutaway. */
export const tankShowcase = () =>
  pick(['arjun-tank', 'type-99-tank', 'type-10-tank', 'altay-tank', 'leclerc-tank', 'k2-black-panther', 'leopard-2'], ['Crew', 'Weight', 'Length', 'Road speed', 'Main gun']);
