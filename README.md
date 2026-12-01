# WARFRONT

*The world. The technology. The history. The power.*

WARFRONT is an educational digital publication covering military technology, history and global defence data, built entirely from public sources. Creative direction and the design system are in [DESIGN_PLAN.md](DESIGN_PLAN.md); the 3.0 upgrade plan and its decisions are in [UPGRADE_PLAN.md](UPGRADE_PLAN.md).

## Run

```bash
npm install
npm run dev        # http://localhost:3000 (the preview config uses 3210)
npm run build && npm start
npm test           # unit tests (vitest): data pipeline, spec parser, game physics and seeds
npm run lint
```

## Data pipelines

Every script is reproducible and writes JSON into `src/data/` (committed, so the site never calls an API at runtime).

```bash
npm run data:indicators  # World Bank WDI 1988–latest: SIPRI spending (US$, % GDP), IISS personnel, SIPRI arms imports/exports, UN population
                         #   → src/data/generated/indicators.json, with licence + last-updated metadata per indicator
npm run data:conflicts   # UCDP/PRIO Armed Conflict Dataset (CC BY 4.0), public CSV → src/data/generated/conflicts.json
                         #   (conflicts per year by type; each country's record). Unmatched location names fail the build.
npm run data:violence   # UCDP Battle-Related Deaths, Non-State Conflict, One-Sided Violence (CC BY 4.0) → src/data/generated/violence.json
                         #   (low/best/high deaths per year and per country; multi-country rows kept separate, never split)
npm run data:countries   # latest-year World Bank figures → src/data/countries.generated.json
npm run data:world       # 197 countries (mledoze/world-countries, ODbL) + flag SVGs (flag-icons, MIT)
npm run data:images      # Commons metadata + credits → WebP plates in public/plates/ → aircraft silhouettes in public/silhouettes/
node scripts/check-sources.mjs   # verifies every cited Wikipedia article exists
```

Nuclear warhead estimates (FAS, *Status of World Nuclear Forces 2026*) have no data file, so they are transcribed by hand in
`src/data/nuclear.ts` with source, date and caveats — re-read the FAS page to update them.

Pure transform helpers live in `scripts/lib/` (`wb.mjs`, `ucdp.mjs`, `unzip.mjs`) and are unit-tested beside them. Every dataset, licence and date is listed on **/data-sources**.

## Structure

```
src/app/              routes: /, /countries, /countries/[slug], /compare, /challenges, /field-log, /technology/…, /global-defence,
                      /history, /articles/…, /explore, /glossary, /treaties, /data-sources (/sources redirects here), /about, /privacy;
                      /search-index.json (prerendered index for the Ctrl+K palette); opengraph-image routes (share cards)
src/components/
  home/               Hero (+ HeroHaze WebGL layer), Manifesto (prologue icons), EraFilmstrip (pinned timeline), Figures + SpendTrend chart
  globe3d/            3D globe (React Three Fiber, lazy): GlobeTour (pinned tour), GlobeScene, texture painter, ProfileCard
  showpieces/         AirShowpiece + JetScene (exploded jet), NavalScale (ships to scale), TankCutaway, SpecPanel (real figures)
  games/              Simulations hub + 13 lazy-loaded games (catalog.ts), GameShell/Result, seeded RNG, projectile physics;
                      engine/ (fixed-step canvas loop, input, juice, Stage) for the real-time games: Berlin Airlift,
                      Aerial Refuelling, Carrier Landing, Sonar Watch, Search and Rescue; Code Room is DOM-based.
                      Each real-time game keeps its rules in a pure module (airlift.ts, refuel.ts, …) with tests
  compare/            CompareClient, CompareCharts (radar + bars), metrics (definitions + percentiles)
  experience/         Motion layer (Lenis, progress bar, micro-interactions), cursor, launch transitions, toasts, settings, rail
src/data/             tech, history, articles, profiles…; indicators.ts / atlas.ts / showpieces.ts (server-only loaders); generated/*.json
src/lib/
  motion/             hooks.ts (useScrollReveal, usePinnedSection, useCountUp, useMagnetic, useTilt, useScramble), interactions, lenis
  experience/         settings (motion/quality), progress & badges, Web Audio cues
  gsap.ts, specs.ts   GSAP setup + motionLevel(); parser for written specs ("2,495 km/h" → 2495 km/h)
scripts/              data pipelines (+ lib/ with tests)
```

## Motion and quality

Experience settings (⊕ in the header) control **Motion** — full / reduced / off — and **Quality** — auto / high / low.

- `full`: Lenis smooth scroll, pinned scenes, parallax, scroll-drawn charts.
- `reduced`: no pins, parallax or smooth scroll; short fades only. Chosen automatically when the OS asks for reduced motion.
- `off`: nothing moves.
- Quality `low` (auto on small touch screens and low-memory devices): no WebGL — the globe, jet and hero haze fall back to cards, a flat
  diagram and the plain photograph.

In code, read the live level with `motionLevel()` (from `src/lib/gsap.ts`) inside effects — it reads storage directly, so it is correct
during hydration — and use `useMotion()` for render decisions. Every pinned section must also read well un-pinned (that is its reduced
and mobile layout).

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, GSAP + ScrollTrigger, Lenis, Motion, three.js +
React Three Fiber (lazy-loaded), d3-scale / d3-shape / d3-geo, vitest.

## Content policy

- Figures carry a source, a year and a licence. Estimates are labelled. Missing figures say "No reliable data". Nothing is real-time.
- No targeting, deployment, basing or operational information. Equipment counts per country are not published here (no open source).
- Historical facts are kept separate from labelled interpretation (see the Battle of Britain scenario).
- Generic models (the 3D jet, the tank cutaway, ship silhouettes) are labelled as schematics; numbers beside them are real published figures.
- Simulations teach how things work — radar identification, projectile physics with a generic ball, carrier deck procedures. Nothing to
  shoot at, no weapon-specific ballistics.

## Experience layer

- **Chapter transitions** (`components/experience/LaunchOverlay.tsx`): seven decorative variants on fixed, pre-authored paths. Launch
  controls are ordinary links, so navigation works without JavaScript and with transitions off. Skip with the button or Esc.
- **Cursor**: fine-pointer devices only; native caret over text fields; can be switched off.
- **Sound**: synthesised with Web Audio (no audio files, so no licences), off by default, with a visible mute control. Sounds only
  confirm actions that are also shown on screen.
- **Progress, badges, daily challenge**: stored only in localStorage (`warfront:progress:v1`); nothing is ever locked behind them.
