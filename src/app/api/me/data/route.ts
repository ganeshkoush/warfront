import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getCurrentUser } from '@/lib/auth';

/**
 * The signed-in user's synced saves and Field Log progress.
 * GET returns the stored copy; PUT replaces it (the browser merges first, see src/lib/sync.tsx).
 */
const MAX_BYTES = 200_000;

export async function GET(req: Request) {
  const user = await getCurrentUser(req.headers);
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const db = await getDb();
  const row = (await db.select().from(schema.userData).where(eq(schema.userData.userId, user.id)).limit(1))[0];
  return Response.json(
    { bookmarks: row?.bookmarks ?? [], progress: row?.progress ?? {}, updatedAt: row?.updatedAt ?? null },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function PUT(req: Request) {
  const user = await getCurrentUser(req.headers);
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const text = await req.text();
  if (text.length > MAX_BYTES) return Response.json({ error: 'Too large' }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const o = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const bookmarks = Array.isArray(o.bookmarks) ? o.bookmarks.filter((x): x is string => typeof x === 'string' && x.length < 200).slice(0, 2000) : [];
  const progress = o.progress && typeof o.progress === 'object' && !Array.isArray(o.progress) ? (o.progress as Record<string, unknown>) : {};
  const db = await getDb();
  const now = new Date();
  await db
    .insert(schema.userData)
    .values({ userId: user.id, bookmarks, progress, updatedAt: now })
    .onConflictDoUpdate({ target: schema.userData.userId, set: { bookmarks, progress, updatedAt: now } });
  return Response.json({ ok: true, updatedAt: now });
}
