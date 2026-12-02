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

## 4. Sign-in (Google and GitHub)

Sign-in is optional for visitors and stays switched off until the keys below are set.

1. **Account database.** In the same Neon project, create a second database named `warfront_auth` and copy its
   connection string. Keep accounts separate from the library database: Alembic manages only the library tables.
   Create the tables once from your machine:

   ```
   $env:AUTH_DATABASE_URL="<warfront_auth connection string>"
   npm run db:migrate
   ```

   Run it again whenever `drizzle/` gains a new migration.
2. **Google.** In console.cloud.google.com, create a project, then go to **APIs & Services → OAuth consent screen**:
   - Set the app name, support email and the authorised domain of your site.
   - Use only the default scopes: openid, email and profile.
   - When ready, switch the publishing status to **In production**. While it is "Testing", only listed test users can sign in.

   Then go to **Credentials → Create credentials → OAuth client ID → Web application**:
   - Authorised JavaScript origins: `https://<your-site>` and `http://localhost:3210`
   - Authorised redirect URIs: `https://<your-site>/api/auth/callback/google` and
     `http://localhost:3210/api/auth/callback/google`
3. **GitHub.** Go to github.com → Settings → Developer settings → **OAuth Apps → New OAuth App**:
   - Homepage URL: `https://<your-site>`
   - Authorization callback URL: `https://<your-site>/api/auth/callback/github`

   GitHub allows one callback URL per app, so make a second app ("WARFRONT (local)") with
   `http://localhost:3210/api/auth/callback/github` for development.
4. **Vercel environment variables:**
   - `BETTER_AUTH_SECRET`: a new long random value. Do not reuse the local one. Generate it with
     `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
   - `BETTER_AUTH_URL`: `https://<your-site>`
   - `AUTH_DATABASE_URL`: the `warfront_auth` connection string.
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`

   Then redeploy. The sign-in page shows only the providers whose keys are present.
5. **Local development:** put the same names in `.env.local`. Leave `AUTH_DATABASE_URL` out there, and a local database is
   created in `.data/auth` automatically.

## 5. After launch

- To update data: edit `backend/data/**`, run `npm run data:library` locally, commit, then run `seed.py` against Neon and
  redeploy the site.
- Images are self-hosted in `public/plates/` and ship with the site. Nothing is hotlinked.
- The free Render plan sleeps when idle, so the first API call after a pause is slow. The site is unaffected because it
  reads the API only at build time.
