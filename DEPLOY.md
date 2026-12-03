# Going live (Phase E)

The site and API are ready to deploy. Step 1 is done (3 December 2026): the library is in Supabase Postgres, row
counts match the local copy, and the public key reads nothing. Step 2 is done too: the API is live at
https://warfront-api.onrender.com (Singapore, free plan). Steps 3 onwards have not been run yet. Each step needs an account and keys that only you
should create, and production data is never touched without you.

## 1. Database: Supabase Postgres (the same project as the accounts)

The library tables live in the `warfront` Supabase project, next to `user_data`. Migration 0004 turns on row-level
security on every library table with no policies, so the site's public key can't read or change them through
Supabase's Data API. Only the API, which connects as the table owner, can. Any table added later needs the same line.

1. In Supabase open **Connect → Session pooler** and copy that string (port 5432, user `postgres.<project-ref>`).
   Don't use the direct connection, which is IPv6-only, or the transaction pooler on 6543.
2. Put it in `backend/.env.production` as `DATABASE_URL=...` with your database password filled in. That file is
   git-ignored. Then build and fill the tables:

   ```
   cd backend
   .venv\Scripts\python tools
emote_db.py           # migrations + upsert, then row counts
   .venv\Scripts\python tools
emote_db.py --check   # row counts only
   ```

3. Keep the string secret. It goes only into `backend/.env.production` and the Render dashboard, never into git.

Neon or any other PostgreSQL host also works: only `DATABASE_URL` changes.

## 2. API: Render

1. On render.com choose **New → Blueprint** and point it at this repository. It reads `backend/render.yaml`.
2. Fill in the two values Render asks for:
   - `DATABASE_URL`: the Supabase session pooler string from step 1.
   - `CORS_ORIGINS`: your website address, for example `https://warfront.vercel.app`.

   `ADMIN_TOKEN` is generated for you.
3. On start, Render runs `python -m app.migrate`, which applies any missing migrations. The tables and data are
   already there from step 1.
4. Never run `seed.py --reset` against production. The script refuses to anyway.
5. Check `https://warfront-api.onrender.com/health` and `/api/equipment?limit=5`.

## 3. Website: Vercel

1. Import the repository on vercel.com (framework: Next.js).
2. Set these environment variables:
   - `API_URL`: the Render address, for example `https://warfront-api.onrender.com`. Pages read the library from it at
     build time and fall back to the built-in copy if it is unreachable.
   - `SITE_URL`: the public site address, used by `sitemap.xml` and `robots.txt`.
3. Deploy. The footer of `/technology` says which source was used ("WARFRONT API" or "built-in copy").

## 4. Accounts: Supabase (email + password, GitHub)

Accounts are optional for visitors. They run on the Supabase project **warfront** (free plan, region ap-south-1). That
project already has the `user_data` table (with row-level security) and the `delete_my_account()` function. The
migration is `user_data_and_account_deletion`.

1. **URL configuration.** In Supabase, go to Authentication → URL Configuration:
   - **Site URL:** `https://<your-site>`. Use `http://localhost:3210` until the site is live.
   - **Redirect URLs:** add `http://localhost:3210/**` and `https://<your-site>/**`.

   Sign-up confirmation, password reset and GitHub sign-in all return to `/auth/callback`. Addresses not on this list are refused.
2. **Email sending.** Supabase's built-in email service is for testing only. It sends a handful of emails per hour, and
   only to members of your Supabase organisation. Before launch, add your own SMTP under Authentication → Emails → SMTP
   Settings. Resend's free plan works well. Otherwise, visitors will not receive confirmation or reset emails.
3. **Password rules (recommended).** Under Authentication → Providers → Email (or Policies), set the minimum length to 8 and
   turn on leaked-password protection if your plan offers it.
4. **GitHub sign-in.** In the GitHub OAuth app (github.com/settings/developers), set the **Authorization callback URL** to
   `https://ivwhibjjpqtwsnpnfvhe.supabase.co/auth/v1/callback`. This is Supabase's address, not the site's, so one app
   serves both local and live. Then go to Supabase → Authentication → Sign In / Providers → **GitHub**, switch it on, and
   paste the Client ID and Client secret. The site shows "Continue with GitHub" automatically once it is on.
5. **Vercel environment variables:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (from
   Supabase → Project Settings → API). Never add the service-role or secret key to the site.
6. **Local development** uses the same two values in `.env.local`.

## 5. After launch

- To update data: edit `backend/data/**`, run `npm run data:library` locally, commit, then run `tools/remote_db.py` and
  redeploy the site.
- Images are self-hosted in `public/plates/` and ship with the site. Nothing is hotlinked.
- The free Render plan sleeps when idle, so the first API call after a pause is slow. The site is unaffected because it
  reads the API only at build time.
