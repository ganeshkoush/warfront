# WARFRONT

*The world. The technology. The history. The power.*

WARFRONT is an educational digital publication covering military technology, history and global defence data, built entirely from public sources. Creative direction and the design system are documented in [DESIGN_PLAN.md](DESIGN_PLAN.md).

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Data pipelines

Both scripts are reproducible and write JSON into `src/data/`.

```bash
npm run data:countries   # World Bank WDI: SIPRI expenditure, IISS personnel → src/data/countries.generated.json
npm run data:world       # 197 countries (mledoze/world-countries, ODbL) + flag SVGs (flag-icons, MIT) → src/data/world.generated.json, public/flags/
npm run data:images      # Commons metadata + credits → WebP plates in public/plates/ → aircraft silhouettes in public/silhouettes/
node scripts/check-sources.mjs   # verifies every cited Wikipedia article exists
```

Images are self-hosted: `scripts/self-host-images.mjs` downloads each Commons file once (cached in `.cache/`, git-ignored),
writes content-hashed WebP variants (640/1280/1920 px on the long edge) to `public/plates/`, and records them in the manifest.
Plates are served with `Cache-Control: immutable`. Credits still link to each original Commons page.

## Structure

```
src/app/          routes: /, /countries (globe + directory), /countries/[slug] (197 profiles), /compare, /challenges, /field-log,
                  /technology, /technology/[domain], /technology/[domain]/[slug], /global-defence, /history, /articles, /articles/[slug],
                  /explore, /about, /sources, /privacy   (old /global-defence/[iso3] URLs redirect to /countries/[slug])
src/components/   home/, globe/, compare/, challenges/, experience/ (cursor, launch transitions, toasts, settings, chapter rail, field log),
                  country/, tech/, map/, history/, articles/, explore/, layout/, ui/
src/data/         tech.ts, domains.ts, history.ts, articles.ts, profiles.ts, sources.ts, *.generated.json
src/lib/          types, formatting, images, bookmarks, gsap helpers; experience/ (settings, progress & badges, Web Audio cues)
scripts/          data pipelines
```

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, GSAP + ScrollTrigger (scroll storytelling), Motion (UI transitions), d3-geo + topojson + Natural Earth (map).

## Content policy

- Figures carry a source and a year. Estimates are labelled. Nothing is real-time.
- There is no targeting, deployment, basing or operational information.
- Historical facts are kept separate from labelled interpretation.
- Explainers are educational essays, not news.

## Experience layer

- **Chapter transitions** (`components/experience/LaunchOverlay.tsx`): seven decorative variants — rocket, flyby, wave, armour, orbit,
  film reel, map. Every shape follows a fixed, pre-authored path; there is no aiming, targeting or trajectory logic. Launch controls are
  ordinary links, so navigation works without JavaScript, with transitions turned off, and under `prefers-reduced-motion`. Skip with the
  button or Esc.
- **Cursor**: fine-pointer devices only; native caret over text fields; can be switched off in Experience settings.
- **Sound**: synthesised with Web Audio, off by default, with a visible mute control in the header.
- **Progress & badges**: stored only in localStorage (`warfront:progress:v1`); nothing is ever locked behind them.
