/**
 * The three-way comparison (Tejas, Rafale, Gripen) used by TrioCompare on those three pages.
 * Each aircraft's full dossier — operators, variants, milestones, gallery — now lives in its JSON file in
 * backend/data/equipment/air/ (the single source of truth); see src/data/library.ts.
 */

/** One row of the three-way comparison. `null` = no reliable published figure. */
export interface TrioJet {
  slug: string;
  short: string;
  variant: string;
  length: number;
  span: number;
  mtow: number;
  thrust: number;
  mach: number;
}

/**
 * Published figures from each article's specifications section. Variants differ: the comparison
 * uses the Tejas Mk 1A, the Rafale C and the Gripen C, and says so on screen.
 */
export const TRIO: TrioJet[] = [
  { slug: 'hal-tejas', short: 'Tejas', variant: 'Mk 1A', length: 13.2, span: 8.2, mtow: 13500, thrust: 85, mach: 1.8 },
  { slug: 'dassault-rafale', short: 'Rafale', variant: 'C', length: 15.27, span: 10.9, mtow: 24500, thrust: 150, mach: 1.8 },
  { slug: 'saab-jas-39-gripen', short: 'Gripen', variant: 'C', length: 14.9, span: 8.4, mtow: 14000, thrust: 80.5, mach: 2 },
];

export const TRIO_SLUGS = new Set(TRIO.map((t) => t.slug));
