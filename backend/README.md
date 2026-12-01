# WARFRONT API (Python + database)

A small FastAPI service that stores the WARFRONT equipment library (aircraft, ships, land arms, systems)
in a real database instead of hard-coded files.

```
Next.js site  ──fetch()──▶  FastAPI (this folder)  ──SQL──▶  PostgreSQL (Neon)
```

## 1. Run it on your PC (no database setup needed)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows   (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python seed.py                    # loads the 108 entries into a local SQLite file
uvicorn app.main:app --reload     # http://127.0.0.1:8000/docs
```

Open **http://127.0.0.1:8000/docs** - you can try every endpoint there with one click.
Run the tests any time with `pytest`.

## 2. Endpoints

| Method | URL | What it does |
|---|---|---|
| GET | `/api/equipment` | List/search. Filters: `domain`, `country`, `category`, `manufacturer`, `q`, `year_from`, `year_to`; `sort` (year/name/country), `order`, `limit`, `offset` |
| GET | `/api/equipment/{slug}` | One entry with specs, facts and sources |
| GET | `/api/countries` | Every country and how many entries it has |
| GET | `/api/domains` | air / naval / land / systems with category counts |
| POST / PUT / DELETE | `/api/equipment[/{slug}]` | Add / replace / remove an entry. Needs header `X-Admin-Token` |

Example: `/api/equipment?domain=naval&country=India`

## 3. Free hosting (about 20 minutes)

### a) Database - Neon (free PostgreSQL)
1. Sign up at neon.com (no card needed), create a project.
2. Copy the **connection string** (`postgresql://...?sslmode=require`).
3. Load your data into it from your PC:
   ```bash
   set DATABASE_URL=postgresql://...your string...      # Windows cmd  (PowerShell: $env:DATABASE_URL="...")
   python seed.py
   ```

### b) API - Render (free web service)
1. Push the project to GitHub (the `backend/` folder must be included; `.env` and `*.db` are git-ignored).
2. On render.com: **New → Blueprint** → pick your repo (it reads `backend/render.yaml`).
3. In the Render dashboard set `DATABASE_URL` (Neon string) and `CORS_ORIGINS` (your website address).
4. Your API will be at `https://warfront-api.onrender.com` - check `/health`.

> Free Render services go to sleep after ~15 minutes without visitors and take about a minute to wake.
> Do **not** use Render's own free Postgres (it expires after 30 days) or SQLite there (the disk is wiped on every restart).

### c) Website - Vercel / Netlify / Render Static
Deploy the Next.js site, and set an environment variable `NEXT_PUBLIC_API_URL` (or `API_URL`) to the Render address.

## 4. Using the API from Next.js

```ts
// src/lib/api.ts
const API = process.env.API_URL ?? 'http://127.0.0.1:8000';

export async function getEquipment(params: Record<string, string> = {}) {
  const res = await fetch(`${API}/api/equipment?${new URLSearchParams({ limit: '200', ...params })}`, {
    next: { revalidate: 3600 },          // cache for an hour so the sleeping API is rarely hit
  });
  if (!res.ok) throw new Error('API error');
  return (await res.json()).items;       // same shape as TechEntry in src/lib/types.ts
}
```

Because the JSON has the same shape as `TechEntry`, you can replace `TECH` imports one page at a time.
Your project's data policy says "the site never calls an API at runtime" - fetching at build time / with `revalidate`
keeps that spirit, because pages are generated ahead of time. Check the Next.js docs in `node_modules/next/dist/docs/`
for the exact caching rules of your Next.js version before wiring this in.

## 5. Adding new data (e.g. more countries)

Either use `/docs` → **POST /api/equipment** (click *Authorize*-style: add header `X-Admin-Token`), or edit
`data/equipment.json` and run `python seed.py` again (existing entries are updated by `slug`, new ones are added).
Every entry must have at least one source, which matches your content policy.

## 6. Next steps (from your `data/schema-proposal.md`)
- Add optional columns/tables: `status`, `operators`, `variants`, `milestones`, `combat_history`.
- Add **Alembic** migrations so schema changes are safe in production.
- Move countries, history eras, articles, glossary and treaties into tables the same way.

## Security notes
- Never commit `.env` or paste your Neon string / admin token in public places.
- Keep `ADMIN_TOKEN` long and random; only the owner needs it.
