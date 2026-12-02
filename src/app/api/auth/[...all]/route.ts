import { getAuth } from '@/lib/auth';

/** Better Auth endpoints: /api/auth/sign-in/social, /api/auth/callback/{google,github}, /api/auth/get-session … */
export async function GET(req: Request) {
  return (await getAuth()).handler(req);
}

export async function POST(req: Request) {
  return (await getAuth()).handler(req);
}
