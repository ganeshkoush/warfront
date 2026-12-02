import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

/**
 * Where Supabase sends people back after GitHub sign-in, email confirmation and password-reset links.
 * Exchanges the one-time code for a session cookie, then continues to `next` (same-site paths only).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const rawNext = url.searchParams.get('next') ?? '/account';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/account';
  const fail = (msg: string) => NextResponse.redirect(new URL(`/sign-in?error=${encodeURIComponent(msg)}`, url.origin));

  const providerError = url.searchParams.get('error_description');
  if (providerError) return fail(providerError);
  if (!code) return fail('The sign-in link is missing its code. Please try again.');

  const sb = await supabaseServer();
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return fail('This link has expired or was already used. Please sign in again.');
  return NextResponse.redirect(new URL(next, url.origin));
}
