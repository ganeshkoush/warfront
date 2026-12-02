import type { TechEntry } from '@/lib/types';
import index from './generated/library-index.json';

/**
 * The technology library — core fields only, safe to use anywhere (including browser components).
 *
 * WHERE THE DATA COMES FROM (since Phase A): backend/data/equipment/<domain>/<slug>.json is the single source of
 * truth. `npm run data:library` validates it, loads it into the database and exports two files:
 *   src/data/generated/library-index.json  ← this module (name, specs, sources …)
 *   src/data/generated/library.json        ← src/data/library.ts (operators, ships, images … — server only)
 * To change an entry, edit its JSON file — not this module.
 */
export const TECH = index.items as TechEntry[];

export const techBySlug = (slug: string) => TECH.find((t) => t.slug === slug);
export const techByDomain = (d: TechEntry['domain']) => TECH.filter((t) => t.domain === d);
