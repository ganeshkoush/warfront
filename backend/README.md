# WARFRONT API (Python + database)

A small FastAPI service that stores the WARFRONT equipment library (aircraft, ships, land arms, systems)
in a real database instead of hard-coded files.

```
backend/data/**/*.json  ──seed.py──▶  database (SQLite locally, Supabase Postgres in production)  ◀──  FastAPI  ◀──  Next.js (build time)
 (source of truth, in git)                (runtime copy, rebuildable)
```

## 1. Run it on your PC (no database setup needed)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows   (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python seed.py                    # migrates the schema, then loads every JSON data file (safe to repeat)
uvicorn app.main:app --reload     # http://127.0.0.1:8000/docs
```

Open **http://127.0.0.1:8000/docs** - you can try every endpoint there with one click.

| Command | What it does |
|---|---|
| `python seed.py` | Alembic `upgrade head`, then upsert countries, equipment, profiles, history, glossary, treaties (matched by slug / ISO3) |
| `python validate_data.py` | Checks the JSON data against the editorial rules (errors must be 0; warnings are the to-do list) |
| `python export.py` | Writes the database back to `src/data/generated/library.json` (the API's exact shape) |
| `python -m app.migrate` | Only applies database migrations |
| `pytest` | API tests, migration-drift test, validator tests |
| `npm run data:to-backend` (project root) | Re-exports the TypeScript data into `backend/data/` (keeps fields already added in JSON) |
| `npm run data:images` (project root) | Downloads, converts and records images, including any `imageCommons` / `images[].commons` named in the JSON |

## 2. Data files (source of truth)

```
data/countries.json                      197 countries (ISO3, slug, name, region)
data/equipment/<domain>/<slug>.json      one file per library entry
data/profiles/<ISO3>.json                country force profiles
data/history/eras.json                   eras and their events
data/glossary.json, data/treaties.json
```
Every field beyond the original ones is optional; see `../data/schema-proposal.md` for the content model.

## 3. Endpoints

| Method | URL | What it does |
|---|---|---|
| GET | `/api/equipment` | List/search. Filters: `domain`, `country`, `category`, `subcategory`, `status`, `operator` (ISO3), `origin` (ISO3), `manufacturer`, `q`, `year_from`, `year_to`; `sort`, `order`, `limit` (≤ 500), `offset` |
| GET | `/api/equipment/{slug}` | One entry with specs, sources, operators, variants, milestones, ships, images (primary + gallery), links |
| GET | `/api/equipment/{slug}/related` | Linked entries, or the same domain and category |
| GET | `/api/countries` | Entries per country-of-origin text (as in v1) |
| GET | `/api/countries/{iso3}` | Country with its editorial profile and counts |
| GET | `/api/countries/{iso3}/operates` | What the country operates — computed from operators, never typed twice |
| GET | `/api/domains` | air / naval / land / systems with category counts |
| GET | `/api/history/eras`, `/api/glossary`, `/api/treaties` | Reference data |
| POST / PUT / DELETE | `/api/equipment[/{slug}]` | Add / replace / remove an entry. Needs header `X-Admin-Token` |

JSON uses camelCase (like the TypeScript types). Example: `/api/equipment?operator=IND&domain=air`

## 3. Free hosting (about 20 minutes)

### a) Database - Supabase Postgres
1. Supabase → **Connect → Session pooler**: copy the string (port 5432) and put it in `backend/.env.production` as
   `DATABASE_URL=...` with your database password filled in (the file is git-ignored).
2. Build the tables and load the data from your PC: `.venv/Scripts/python tools/remote_db.py`.
   Row-level security (migration 0004) keeps the tables closed to Supabase's public key.

### b) API - Render (free web service)
1. Push the project to GitHub (the `backend/` folder must be included; `.env` and `*.db` are git-ignored).
2. On render.com: **New → Blueprint** → pick your repo (it reads `backend/render.yaml`).
3. In the Render dashboard set `DATABASE_URL` (the session pooler string) and `CORS_ORIGINS` (your website address).
4. Your API will be at `https://warfront-api.onrender.com` - check `/health`.

> Free Render services go to sleep after ~15 minutes without visitors and take about a minute to wake.
> Do **not** use Render's own free Postgres (it expires after 30 days) or SQLite there (the disk is wiped on every restart).

### c) Website - Vercel / Netlify / Render Static
Deploy the Next.js site, and set an environment variable `NEXT_PUBLIC_API_URL` (or `API_URL`) to the Render address.

## 4. Using the API from Next.js

`src/lib/api.ts` → `getLibrary()`. This Next.js version uses **Cache Components**, so the old `fetch(…, { next: { revalidate } })`
pattern is replaced by `'use cache'` + `cacheLife('hours')`: the result is baked into the static page during `next build`, and the
site never calls the API at run time. If the API is unreachable the page falls back to the built-in TypeScript data, and says so
under the library ("Library data: built-in copy …"). `/technology` is the first page switched; set `API_URL` when building.

## 5. Adding new data

Edit or add a file in `data/equipment/<domain>/<slug>.json`, run `python validate_data.py`, then `python seed.py`
(existing entries are updated by slug, new ones added). `/docs` → POST/PUT also works for one-off edits, but copy the change
into the JSON files — they are the source of truth.

## 6. Migrations (Alembic)

`migrations/versions/0001_baseline.py` (the original three tables) and `0002_content_model.py` (everything else), `0003_operators_note.py`, and `0004_row_level_security.py` (PostgreSQL only: closes every table to Supabase's public key; add any new table to its list). To change the
schema: edit `app/models.py`, then `alembic revision --autogenerate -m "what changed"`, review the file, and run `python seed.py`.
`tests/test_migrations.py` fails if models and migrations ever disagree. A database created before Alembic is stamped at
0001 automatically. Never run destructive commands against production without the owner's say-so.

## Security notes
- Never commit `.env` or paste your database string / admin token in public places.
- Keep `ADMIN_TOKEN` long and random; only the owner needs it.
