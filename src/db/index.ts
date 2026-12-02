import 'server-only';
import path from 'node:path';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

/**
 * The account database.
 * - Production: AUTH_DATABASE_URL points at PostgreSQL (Neon). Run `npm run db:migrate` once per deploy.
 * - Local development: with no AUTH_DATABASE_URL, an in-process PGlite database in ./.data/auth is used and
 *   migrated automatically, so nothing needs installing.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const g = globalThis as unknown as { __warfrontDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.AUTH_DATABASE_URL;
  if (url) {
    const { Pool } = await import('pg');
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const pool = new Pool({ connectionString: url, max: 5 });
    return drizzle(pool, { schema }) as unknown as Db;
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const dir = path.join(process.cwd(), '.data', 'auth');
  const fs = await import('node:fs');
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), 'drizzle') });
  return db as unknown as Db;
}

/** One shared connection per server process (survives dev hot reloads). */
export function getDb(): Promise<Db> {
  // A failed connection is not cached, so the next request retries.
  g.__warfrontDb ??= connect().catch((err) => {
    g.__warfrontDb = undefined;
    throw err;
  });
  return g.__warfrontDb;
}

export { schema };
