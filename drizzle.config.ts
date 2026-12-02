import { defineConfig } from 'drizzle-kit';

/**
 * Account database migrations (src/db/schema.ts → ./drizzle).
 *   npm run db:generate   – write a new migration after changing the schema
 *   npm run db:migrate    – apply migrations to AUTH_DATABASE_URL (production / Neon)
 * Local development applies them automatically to the PGlite database in ./.data/auth.
 */
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.AUTH_DATABASE_URL ?? '' },
});
