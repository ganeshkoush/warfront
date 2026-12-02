# Going live (Phase E)

The site and API are ready to deploy. Nothing below has been run yet. Each step needs an account and keys that only you
should create, and production data is never touched without you.

## 1. Database: Neon (PostgreSQL)

1. Create a free project at neon.tech and copy its connection string
   (`postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require`).
2. Keep it secret. It goes only into the Render dashboard (step 2) and your local `backend/.env`, never into git.

## 2. API: Render

1. On render.com choose **New → Blueprint** and point it at this repository. It reads `backend/render.yaml`.
2. Fill in the two values Render asks for:
   - `DATABASE_URL`: the Neon connection string.
   - `CORS_ORIGINS`: your website address, for example `https://warfront.vercel.app`.

   `ADMIN_TOKEN` is generated for you.
3. On start, Render runs `python -m app.migrate`, which creates the tables on the empty Neon database.
4. Load the data once, from your machine. It is an upsert, so running it twice is safe:

   ```
   cd backend
   set DATABASE_URL=<your Neon string>      (PowerShell: $env:DATABASE_URL="...")
   .venv\Scripts\python seed.py
   ```

   Never run `seed.py --reset` against Neon. The script refuses to anyway.
5. Check `https://<your-api>.onrender.com/health` and `/api/equipment?limit=5`.

## 3. Website: Vercel

1. Import the repository on vercel.com (framework: Next.js).
2. Set these environment variables:
   - `API_URL`: the Render address, for example `https://warfront-api.onrender.com`. Pages read the library from it at
     build time and fall back to the built-in copy if it is unreachable.
   - `SITE_URL`: the public site address, used by `sitemap.xml` and `robots.txt`.
3. Deploy. The footer of `/technology` says which source was used ("WARFRONT API" or "built-in copy").

## 4. After launch

- To update data: edit `backend/data/**`, run `npm run data:library` locally, commit, then run `seed.py` against Neon and
  redeploy the site.
- Images are self-hosted in `public/plates/` and ship with the site. Nothing is hotlinked.
- The free Render plan sleeps when idle, so the first API call after a pause is slow. The site is unaffected because it
  reads the API only at build time.
