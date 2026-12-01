# Proposed schema additions — awaiting "go"

Everything below is **optional**, so the 108 existing entries stay valid and every page keeps building.
Nothing here has been applied yet.

## 1. Library entries (`src/lib/types.ts` → `TechEntry`)

```diff
 export interface Source {
   label: string;
   url: string;
+  /** date read, e.g. "1 Dec 2026" (shown as "READ 1 DEC 2026") */
+  read?: string;
+  /** where it sits in the source hierarchy */
+  kind?: 'official' | 'reference' | 'museum' | 'wikipedia' | 'news';
 }

 export interface Spec {
   label: string;           // from a fixed vocabulary per domain (see §2) — the validator enforces it
   value: string;           // metric first: "15.06 m (49 ft 5 in)"
   estimate?: boolean;
+  /** which references support this figure (indexes into `sources`); numeric specs need ≥ 2 */
+  refs?: number[];
+  /** for figures that change over time, e.g. "2025" */
+  asOf?: string;
+  /** e.g. "Block 50", "full load", "sources differ: 9,850–10,300 kg" */
+  note?: string;
 }

+/** A quantity that is only true at a date, with its source. */
+export interface Count {
+  value: number | string;  // number, or "c. 200" / "more than 200"
+  asOf: string;            // "Mar 2020"
+  ref: number;             // index into `sources`
+  estimate?: boolean;
+}
+
+export interface Operator {
+  iso3: string;                        // links to /countries/<slug>
+  service?: string;                    // "Indian Air Force"
+  role: 'primary' | 'operator' | 'former';
+  years?: string;                      // "2002–present"
+  ordered?: Count;                     // only when a public source states it
+  inService?: Count;                   // see policy question 1
+  notes?: string;
+}
+
+export interface Variant { name: string; years?: string; note: string; iso3?: string }
+export interface Milestone { date: string; text: string }        // date like "2 Feb 1974"
+export interface CombatUse { conflict: string; years: string; summary: string; refs?: number[] }
+export interface ShipInClass {
+  name: string; pennant?: string; commissioned?: string;
+  fate?: 'building' | 'active' | 'reserve' | 'decommissioned' | 'lost' | 'museum';
+  note?: string;                                                   // never positions or deployments
+}

 export interface TechEntry {
   slug: string; name: string; domain: Domain; category: string; country: string;
   manufacturer?: string; year: number; milestone: string; image: string;
   summary: string; significance: string; specs: Spec[]; facts?: string[]; sources: Source[];
+  designation?: string;          // "F-16C"
+  nickname?: string;             // "Viper"
+  subcategory?: string;          // fixed vocabulary per domain: fighter, destroyer, MBT, SP-howitzer…
+  status?: 'prototype' | 'in-production' | 'in-service' | 'retired' | 'cancelled' | 'museum';
+  coDevelopers?: string[];       // ISO3 codes for multinational programmes
+  numberBuilt?: Count;
+  numberPlanned?: Count;
+  armamentTypes?: string[];      // calibres and weapon FAMILY names only, e.g. "20 mm M61 cannon", "AIM-120 AMRAAM"
+  operators?: Operator[];
+  variants?: Variant[];
+  milestones?: Milestone[];
+  combatHistory?: CombatUse[];   // documented events only
+  ships?: ShipInClass[];         // naval classes
+  related?: string[];            // slugs; the validator checks they exist
+  gallery?: string[];            // extra image ids from images.generated.json
+  lastVerified?: string;         // "1 Dec 2026"
 }
```

**Why numbers stay in `specs[]` instead of 40 separate typed fields:** one rendering path for every page, and every
figure can carry its own `estimate`, `refs`, `asOf` and `note`. The validator gives the same safety as typed
fields by enforcing a **fixed label list per domain** and a units pattern per label.

The existing `src/data/fighters.ts` dossiers would move into these fields (`operators`, `variants`, `milestones`,
`gallery`), so there is one source of truth.

## 2. Spec label vocabulary (validator-enforced)

- **Air:** Crew · Length · Wingspan · Height · Wing area · Empty weight · Max take-off weight · Fuel capacity ·
  Engine(s) · Max speed · Cruise speed · Combat radius · Ferry range · Service ceiling · Climb rate · g limits ·
  Radar · Entered service · Retired
- **Naval:** Displacement · Length · Beam · Draught · Propulsion · Speed · Range · Endurance · Complement ·
  Aircraft carried · Sensors · Combat system · Entered service · Ships
- **Land:** Crew · Passengers · Weight · Length · Width · Height · Armour · Main armament · Secondary armament ·
  Engine · Power-to-weight · Speed (road) · Range (road) · Fording · Entered service · Number built
- **Systems:** Introduced · Role · Guidance type · Range class · Platforms

## 3. Country force profile (`CountryProfile`, all optional)

```diff
 export interface CountryProfile {
   iso3; overview; air; naval; inventory; history; land?; industry?; sources;
+  branches?: string[];                        // "Indian Army", "Indian Navy", "Indian Air Force"
+  systems?: string;                           // fills the "Defence technology — not documented" box
+  founded?: { service: string; date: string }[];
+  programmes?: { name: string; slug?: string }[];   // indigenous programmes, linked when in the library
+  arms?: { direction: 'import' | 'export'; partner: string; what: string; years: string; ref: number }[];  // SIPRI Arms Transfers
+  alliances?: string[];                       // treaty slugs link to /treaties
+  timeline?: Milestone[];
+  lastVerified?: string;
 }
```
"What it operates" on each country page would be **computed** from `operators[]`, never typed twice.

## 4. History (`src/data/history.ts`, new optional `WARS` list)

```ts
interface War {
  slug: string; name: string; dates: string; region: string;
  belligerents: { iso3: string; side: string }[];
  causes: string;                         // neutral wording
  battles?: { name: string; date: string; summary: string }[];
  systems?: { side: string; slug: string }[];   // links to library entries
  outcome: string;
  casualties?: { range: string; ref: number; note: 'estimates vary' };
  legacy?: string; treaties?: string[]; sources: Source[];
  interpretation?: string;                // rendered in a box labelled "Editorial analysis, not established fact"
}
```
