# WARFRONT — Design Plan

> Understanding the evolution of modern warfare.

## 0. Skills & constraints

- **god-tier-web-design** — loaded and followed (phases A–F).
- **Scroll Craft** — *not installed in this environment.* Only `god-tier-web-design` exists in the plugin. Per that skill's fallback rule, scroll storytelling is implemented with **GSAP + ScrollTrigger** (pinning, scrubbing, horizontal sequences) and **Motion (Framer Motion)** (component transitions, layout animation, presence). No Scroll Craft APIs are invented.
- Educational, public-information site. **No** targeting, weapon control, tactical guidance, deployment or operational location data.

## 1. Concept — "The Documentary Archive"

WARFRONT reads like a printed defence quarterly that learned to move: archival plate numbers, photographer credits, sourced figures, and a restrained cinematic cadence. Every image is *a plate* with a caption and licence; every number is *a figure* with a source and a year. Credibility is part of the aesthetic.

Three words: **sober, archival, kinetic.**

## 2. Brand personality → design decisions

| Trait | Decision |
|---|---|
| Authoritative | Huge serif display type set in caps, tight tracking, long measure discipline |
| Cinematic | Full-bleed night photography, letterbox crops, slow scale-on-scroll, grain |
| Technological | Monospaced metadata, plate/figure numbering, hairline rules, SVG radar sweep |
| Editorial | Asymmetric 12-col grid, drop caps, pull quotes, captions, bylines |
| Serious | No neon, no HUD brackets, no glow; orange used only as a signal |

## 3. Colour system

| Token | Hex | Role |
|---|---|---|
| `--ink-0` tactical black | `#090B09` | page base, footer |
| `--ink-1` deep charcoal | `#101311` | sections, surfaces |
| `--olive` military olive | `#343D2C` | surface accent, map land fill (active) |
| `--moss` muted green | `#69765A` | secondary accent, map scale |
| `--sand` | `#C8BFA8` | captions, secondary text on dark |
| `--paper` warm white | `#EAE9E1` | primary text; inverted "paper" sections |
| `--signal` | `#D9782D` | single signal accent: active states, key figures, focus rings |
| `--alert` muted red | `#9C3A32` | editorial warnings ("Estimate", "Interpretation") |
| `--steel` | `#8B8E86` | tertiary/metadata |
| `--line` | `rgba(234,233,225,.14)` | hairlines |

Two section "papers": **night** (ink on black) and **archive** (charcoal on warm white) for the History and Articles reading surfaces — the visual rhythm alternates darkness and paper like a documentary cutting to archival documents.

## 4. Typography

- **Display — Instrument Serif** (400, roman + italic). Set in uppercase at 9–16vw for headlines; italic for editorial asides. Chosen because a high-contrast serif in caps reads as *documentary title card*, not *game UI*.
- **Sans — Inter Tight** (400–600). Body, UI, navigation. Tight metrics suit dense captions.
- **Mono — IBM Plex Mono** (400/500). Metadata, plate numbers, figure labels, source lines. Uppercase, +0.12em tracking, 10–12px.
- Fluid scale with `clamp()`; body 17–19px, 62–68ch measure.

## 5. Layout philosophy

12-column grid with a wide outer margin (`clamp(16px, 4vw, 64px)`). Sections deliberately differ:

| Section | Composition |
|---|---|
| Hero | Full-bleed photograph, headline bottom-left, metadata column right, plate caption |
| Manifesto | Pinned, single statement revealed word-by-word on scroll |
| Eras | Pinned horizontal filmstrip of eight eras |
| Figures | Paper section, oversized counters with source lines |
| Air | Horizontal gallery of plates with category/country filters |
| Naval | Full-bleed clip-path expanding reveal, then a split "ship register" list |
| Land | Engineering split: sticky image left, chronological spec list right |
| Systems | Dark diagrammatic section, animated SVG radar sweep, index of concepts |
| Global map | Dark cartographic panel, choropleth with side dossier |
| Articles | Asymmetric magazine grid (1 lead + 2 + list) on paper |
| Closing | Letterbox photograph, giant wordmark rising into footer |

## 6. Component language

Hairline rules instead of boxes; square corners (radius 0–2px); captions as `PLATE 014 — Subject · Credit · Licence`; tags as mono text with a leading square; buttons as underlined text or outlined rectangles with a signal-orange fill on hover. Bookmarks use a simple ribbon glyph.

## 7. Image direction

Wikimedia Commons only, predominantly public-domain US DoD / UK MOD (OGL) photography plus CC-licensed images with attribution. Night, dusk and overcast scenes preferred; a unified grade is applied in CSS (`grayscale(.2) contrast(1.05) brightness(.85)`) plus film grain so mixed sources feel like one archive. Every image has credit, licence and a link to its Commons page. All URLs verified (HTTP 200) by `scripts/build-images.mjs`.

## 8. Motion language

Easing `cubic-bezier(.2,.7,.1,1)` ("documentary ease"); durations 0.6–1.4s. Motion is reserved for **signature moments**:

1. **Hero ignition** — letterbox bars open, headline lines rise out of masks, metadata types in; on scroll the photograph slowly scales and darkens while the headline drifts upward.
2. **Manifesto** — pinned statement; words brighten from 15% to 100% as you scroll.
3. **Eras filmstrip** — vertical scroll drives a horizontal pan across 3,000 years.
4. **Naval reveal** — a narrow letterbox window expands to full-bleed ocean.
5. **Figures** — counters run once when entering the viewport.

Everything else uses a single subtle fade-up reveal. `prefers-reduced-motion` disables pinning/scrubbing and shows final states. Mobile disables pinning for the filmstrip (becomes native horizontal swipe).

## 9. Interaction principles

All controls do something real:

1. Interactive world map (hover/focus/click → country dossier; keyboard accessible list fallback; search).
2. Technology library with full-text search + domain/category filters (`/explore`).
3. Aircraft explorer (category + country filters).
4. Naval vessel explorer (type filter, register list ↔ preview).
5. Historical timeline (era navigation, fact vs interpretation labels).
6. Article search + category filter.
7. Detail pages for every technology entry and article.
8. Bookmarks persisted in `localStorage`, viewable in Explore → Saved.
9. Responsive navigation with full-screen mobile menu.

## 10. Data integrity

| Data | Source | Notes |
|---|---|---|
| Military expenditure (USD, % GDP) | SIPRI Military Expenditure Database via World Bank WDI (`MS.MIL.XPND.CD`, `MS.MIL.XPND.GD.ZS`) | Fetched by `scripts/build-countries.mjs`; year shown per value; SIPRI-flagged estimates noted |
| Armed forces personnel | IISS *The Military Balance* via World Bank WDI (`MS.MIL.TOTL.P1`) | Latest year 2020; marked as estimate, includes paramilitary |
| Country overviews | Editorial summaries of public sources | Labelled qualitative; no deployment data |
| Aircraft / ships / vehicles | Manufacturer & service fact sheets, Wikipedia infoboxes | Only widely documented figures; "—" when not public |
| Images | Wikimedia Commons | Credit + licence + source link |

Nothing is presented as real-time. Articles are labelled **Explainers**, not news, and list their sources.

## 11. Architecture

```
src/
  app/                 routes (/, /technology, /technology/[domain], /technology/item/[slug],
                       /global-defence, /history, /articles, /articles/[slug], /explore, /about, /sources, /privacy)
  components/          layout/, home/, tech/, map/, history/, articles/, ui/
  data/                images.generated.json, countries.generated.json, tech.ts, history.ts, articles.ts, profiles.ts
  lib/                 types.ts, format.ts, bookmarks.tsx, motion.ts
scripts/               build-images.mjs, build-countries.mjs (data pipelines)
```

## 12. Quality gates

Run in browser at 1440, 1024, 768, 390 and 360 widths; no horizontal overflow; keyboard pass; reduced-motion pass; console clean; all image URLs 200; `next build` passes.

---

# WARFRONT 2.0 — "The Interactive Universe"

> The world. The technology. The history. The power.

## 13. What changed and why

Version 2 keeps the documentary-archive identity and adds a **game-like layer of navigation** on top of it: the content stays
sober and sourced; the *movement between* content becomes cinematic. Scroll Craft is still not installed, so scroll storytelling
continues on GSAP + ScrollTrigger and Motion.

| Brief requirement | Implementation |
|---|---|
| Palette 2.0 | `#080B09` / `#111612` / `#343F2B` / `#56674A` / `#C9C0A9` / `#E9E8E0`; warning red `#B83C32` for fills and paper, lifted to `#D0564A` for text on dark (4.8:1 contrast). The orange signal is retired. |
| Custom cursor | Reticle + rotating ticks; states for nav, interactive, launch, card (leans with velocity), drag, loading; click pulse with a short coordinate readout. `mix-blend-mode: difference`, pointer-events none, hidden over text fields and on touch. |
| Missile-style transitions | `LaunchOverlay`: rocket, flyby, wave, armour + dust, orbit + iris, film-reel countdown, map expansion. Decorative silhouettes on fixed paths only. Skip button, Esc, reduced-motion bypass, real `<a href>` fallback. |
| Global coverage | 197 countries (UN members, 2 observer states, Kosovo, Taiwan with neutral status notes) in seven regions; availability states `profile` / `statistics` / `limited`. 46 editorial profiles across all regions. |
| Globe | Canvas orthographic globe (d3-geo), drag/keyboard rotate, pinch/buttons zoom (ordinary wheel keeps scrolling the page), search combobox, region fly-to, availability shading, preview card with flag, "Open profile" launches the map transition. Accessible directory below. |
| Country profiles | `/countries/[slug]`: flag, capital, region, area, intro or honest availability statement; four stat blocks each with value, unit, year, source link, verification date; reserve personnel explicitly "not in open data"; trend; regional peers; organisation / air / navy / land / technology chapters with "Not documented" states; timeline mentions; borders. |
| Comparison | Up to five countries; each metric separately with year and estimate flags; indexed or absolute trend; qualitative side-by-side table; no composite score, stated explicitly. |
| Technology universe | +38 entries from 14 countries (Brazil, Japan, South Korea, India, China, Pakistan, South Africa, Türkiye, France, Finland, Australia, Germany/Italy, Soviet Union, Europe); new categories: trainer/light combat, search & rescue, helicopter carrier, artillery. |
| History | Events added from China, India, Japan, Korea, Egypt, Ethiopia, the Ottoman Empire, the Soviet Union, Vietnam, Iran/Iraq and the African Union. |
| Progression | Field log, 21 badges, region-explorer toasts ("ASIA EXPLORER — INDONESIA DISCOVERED"), chapter unlock cue on the home rail. localStorage only; nothing gated. |
| Mini experiences | Silhouette ID (build-time Otsu silhouettes, reviewed), country of origin, place in time, order the timeline, where in the world. Hints at half points, explanations and source links. |
| Sound | Web Audio synthesis; off by default; header mute; ambient drone is a separate opt-in. |

## 14. Signature moments (v2)

1. **The launch** — a "Ready to explore the next frontier?" hand-off before every home chapter, each with its own transition.
2. **The globe** — a quiet, slowly turning world at equal weight; selecting a country flies the camera there.
3. **The discovery** — the first visit to any country stamps the field log with a region-explorer toast.
