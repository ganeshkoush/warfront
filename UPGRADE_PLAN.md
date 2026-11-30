# WARFRONT 3.0 — upgrade plan

## What is already there (we build on it, nothing is rewritten)
- **Stack:** Next.js 16.4.6 (App Router, `cacheComponents` on), React 19.3, TypeScript, Tailwind 4.
- **Motion:** GSAP 3.15 with ScrollTrigger (`src/lib/gsap.ts`) and Motion 14 (`motion/react`).
- **Not installed:** Lenis, three.js or R3F, D3 scales, and any test runner.
- **Already working:**
  - The prologue is already pinned and scrubbed.
  - Chapter rail, toasts, crosshair cursor, the LAUNCH button, the settings menu (sound, ambient, cinematic, cursor) and the field log in localStorage.
  - A 2D canvas globe made with d3-geo.
  - `/compare`, `/sources` and `/challenges` (quiz and silhouettes).
  - Synthesised Web Audio, so there are no audio files and no licences to track.
- **Data today:** the World Bank API (SIPRI and IISS series), mledoze/world-countries (the same data REST Countries serves) and 337 self-hosted Wikimedia images, each with its credit.

## New libraries (all installed into the project folder only)
| Library | Used for |
|---|---|
| `lenis` | Smooth scroll, driven by GSAP's ticker |
| `three`, `@react-three/fiber`, `@react-three/drei` | One 3D stack for the hero haze, the Air showpiece and the 3D globe. It loads lazily. |
| `d3-scale`, `d3-shape`, `d3-array` | Charts: we draw them ourselves, and the animation runs on GSAP |
| `vitest` (dev only) | Unit tests for the data scripts |

What I'd leave out:
- **Howler:** our sounds are synthesised, so there are no audio files that would need licences.
- **Matter.js:** a few lines of numerical integration on a canvas cover every game.

## Per phase
1. **Motion foundation**
   - Lenis synced to ScrollTrigger.
   - A Motion setting (full / reduced / off) and a Quality setting (high / low) added to the existing menu.
   - Hooks: `useScrollReveal`, `usePinnedSection`, `useCountUp`, `useMagnetic`, `useScramble`.
   - A scroll progress bar, and the chapter rail driven by ScrollTrigger.
2. **Hero, prologue and history**
   - **Hero:** a layered parallax plate, a WebGL heat-haze shader, mouse parallax and four headline lines revealed by masks.
   - **Prologue:** line-art icons drawn for each red word.
   - **History:** "Eight Eras of War" becomes a pinned horizontal track with a self-drawing timeline line and a year counter, and the background colour and grain change for each era.
3. **Data and figures**
   - Scripts in `/scripts` write JSON to `src/data/generated/`, each file with `generated`, `source`, `licence` and `url` fields.
   - Charts on the home page:
     - count-up figures;
     - a top-10 bar chart;
     - a 1988–2025 trend line drawn as you scroll.
   - The `/data-sources` page.
4. **Globe and compare**
   - An R3F globe in which a country's glow follows its spending. It flies to the country in each scroll chapter, and clicking a country opens an animated profile card.
   - Compare gets animated bars and a radar chart.
5. **Air, naval and land showpieces**
   - **Air:** a 3D aircraft that comes apart into labelled parts.
   - **Naval:** a ship lineup at true scale with a waterline.
   - **Land:** a tank cutaway (see note C).
6. **Games**, each lazily loaded:
   - Silhouette 2.0
   - Radar Operator (with IFF)
   - Ballistics Lab
   - Carrier Deck
   - Timeline drag-and-drop
   - Battle of Britain scenario (the Chain Home radar network)
   - A daily challenge and badges.
7. **Polish:** Lighthouse, accessibility, tests, and removing dead code.

## Data sources and what they can honestly give us
| Data | Source | Licence | Notes |
|---|---|---|---|
| Spending in US$ and % of GDP, personnel | World Bank WDI (from SIPRI and IISS) | CC BY 4.0 | Already in use; extend back to 1988 |
| Arms imports/exports (TIV) | SIPRI Arms Transfers | Free to reuse with citation | No API: the CSV is exported once by hand and stored in the repo |
| Population, capital, flags, region | world-countries (REST Countries data) + Wikidata | ODbL / CC0 | |
| Equipment specs | Wikidata SPARQL | CC0 | Cross-checked by hand against Wikipedia; disagreements shown side by side |
| Conflicts | UCDP | CC BY 4.0 | Correlates of War: free, cite |
| Nuclear warheads | FAS Status of World Nuclear Forces | Facts, cited | Always labelled "estimate" |
| Images | Wikimedia Commons, DVIDS | PD / CC | Author, licence and link already stored |

## Decisions I need from you
- **A. Git.** The repository this project sits in starts at `C:\Users\Ganesh`, which is your whole home folder, so nothing is committed yet.
  - I'd like to run `git init` inside `defence/` so the data JSON can be committed safely.
  - That changes nothing outside the folder. OK?
- **B. Aircraft, ship and tank counts per country** have no openly licensed source. The IISS Military Balance is paywalled, and Global Firepower is unsourced and copyrighted.
  - Compare will show "No reliable data" for these and link to where the published figures are.
  - It will not show guessed numbers.
- **C. Ballistics.** Your first brief ruled out trajectory calculation, and this one asks for it. I'd build it as a physics classroom:
  - generic gravity, drag and wind on an illustrative projectile;
  - historic cannon (for example Napoleonic field guns) compared with their recorded ranges;
  - modern artillery shown only as published maximum ranges, with no firing tables.
  - For the land showpiece I'd use the **tank cutaway**, not the shell-range arc.
- **D. The 3D aircraft.** Free-licence glTF models of real types mostly live on Sketchfab (CC BY) and must be downloaded.
  - I'd start with a clean procedural model labelled "generic jet fighter".
  - If you'd prefer a real model, approve the download, and I'll show you the file and its licence first.
- **E. `/sources` already exists.** I'll add `/data-sources` as the full catalogue and redirect `/sources` to it.

## Status (30 Nov 2026)
All seven phases are implemented. Notes on what changed from the plan:
- **Ballistics** became a projectile-physics lab with a generic ball. The library has no sourced historic cannon ranges, so none are shown.
- **Nuclear arsenals (FAS) and conflicts (UCDP)** were added afterwards: UCDP/PRIO v26.1 through `npm run data:conflicts`, and FAS 2026 estimates transcribed into `src/data/nuclear.ts`. Both appear on country pages, Global defence and /data-sources.
- **Sound** uses the existing synthesised Web Audio cues instead of Howler, so there are no audio files and no licences to track.
- **The 2D `/countries` globe** is unchanged; the new 3D globe is on the home page.

Lighthouse (desktop, production build, localhost) is noisy on the development laptop because other apps share the CPU.
- **Inner pages:** 91–100 for performance, 96–100 for accessibility, and 100 for best practices and SEO.
- **Home page:** 59–87 for performance across runs. The main-thread work comes from many interactive scenes on one page.
- **Mitigations in place:**
  - Suspense boundaries hydrate each chapter separately.
  - Scroll scenes are set up in the browser's idle time (`src/lib/motion/idle.ts`).
  - Below the fold, the quality setting is applied only when a section comes near.
  - The world map mounts when it approaches.
  - The WebGL haze starts once the page is idle, and software WebGL counts as low quality.
- **Next step:** measure a deployed build on PageSpeed Insights.
