import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getCurrentUser } from '@/lib/auth';

/** "Download my data": everything WARFRONT stores about the signed-in user, as one JSON file. */
export async function GET(req: Request) {
  const user = await getCurrentUser(req.headers);
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const db = await getDb();
  const [profile] = await db
    .select({ name: schema.user.name, email: schema.user.email, image: schema.user.image, createdAt: schema.user.createdAt })
    .from(schema.user)
    .where(eq(schema.user.id, user.id));
  const accounts = await db
    .select({ provider: schema.account.providerId, linkedAt: schema.account.createdAt })
    .from(schema.account)
    .where(eq(schema.account.userId, user.id));
  const [data] = await db.select().from(schema.userData).where(eq(schema.userData.userId, user.id));
  const out = {
    exportedAt: new Date().toISOString(),
    profile,
    signInMethods: accounts,
    saved: data?.bookmarks ?? [],
    progress: data?.progress ?? {},
  };
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="warfront-my-data.json"',
      'Cache-Control': 'private, no-store',
    },
  });
}
