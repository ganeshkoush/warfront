import 'server-only';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { getDb, schema } from '@/db';

/**
 * Sign-in with GitHub (Better Auth). It is enabled only when the GitHub client ID and secret are set in the
 * environment, so the site still builds and runs before the OAuth app exists.
 *
 * Required environment (see .env.example):
 *   BETTER_AUTH_SECRET   long random string used to sign session cookies
 *   BETTER_AUTH_URL      public site address, e.g. http://localhost:3210 or https://warfront.vercel.app
 *   GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET
 *   AUTH_DATABASE_URL    PostgreSQL for accounts (production); unset locally = PGlite in ./.data/auth
 */
export const GITHUB_ENABLED = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

async function create() {
  const db = await getDb();
  return betterAuth({
    appName: 'WARFRONT',
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    socialProviders: GITHUB_ENABLED
      ? {
          // Only the public profile and email are requested (scope "user:email").
          github: { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! },
        }
      : {},
    user: { deleteUser: { enabled: true } },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, window: 60, max: 60 },
    telemetry: { enabled: false },
    plugins: [nextCookies()],
  });
}

type Auth = Awaited<ReturnType<typeof create>>;
const g = globalThis as unknown as { __warfrontAuth?: Promise<Auth> };

export function getAuth(): Promise<Auth> {
  g.__warfrontAuth ??= create().catch((err) => {
    g.__warfrontAuth = undefined;
    throw err;
  });
  return g.__warfrontAuth;
}

/** The signed-in user for this request (narrow shape), or null. Reads the request cookies. */
export async function getCurrentUser(headers: Headers) {
  const auth = await getAuth();
  const s = await auth.api.getSession({ headers });
  if (!s) return null;
  return { id: s.user.id, name: s.user.name, email: s.user.email, image: s.user.image ?? null };
}
