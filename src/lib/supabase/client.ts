'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';

/**
 * Supabase in the browser: accounts (email + password, GitHub) and the user's synced data.
 * The URL and publishable key are public by design; row-level security in the database limits each user to their own row.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const SUPABASE_ENABLED = Boolean(URL && KEY);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!SUPABASE_ENABLED) throw new Error('Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).');
  client ??= createBrowserClient(URL!, KEY!);
  return client;
}

/** The narrow user shape the UI needs. */
export interface AccountUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  provider: string;
}

function toAccountUser(u: User): AccountUser {
  const m = (u.user_metadata ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const email = u.email ?? '';
  return {
    id: u.id,
    email,
    name: str(m.full_name) ?? str(m.name) ?? str(m.user_name) ?? email.split('@')[0],
    image: str(m.avatar_url),
    provider: (u.app_metadata?.provider as string | undefined) ?? 'email',
  };
}

// ── shared session store (one auth listener for the whole page) ──
interface SessionState {
  user: AccountUser | null;
  loading: boolean;
}
let state: SessionState = { user: null, loading: true };
const listeners = new Set<() => void>();
let started = false;

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  if (!SUPABASE_ENABLED) {
    state = { user: null, loading: false };
    return;
  }
  const sb = supabase();
  sb.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ? toAccountUser(session.user) : null;
    if (user?.id === state.user?.id && user?.name === state.user?.name && user?.image === state.user?.image && !state.loading) return;
    state = { user, loading: false };
    listeners.forEach((l) => l());
  });
}

const SERVER: SessionState = { user: null, loading: true };

/** Current account (or null) and whether it is still being restored from the browser's stored session. */
export function useAccount(): SessionState {
  return useSyncExternalStore(
    (cb) => {
      start();
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      start();
      return state;
    },
    () => SERVER,
  );
}

/** Absolute URL of the sign-in callback, returning to `next` afterwards. */
export function callbackUrl(next: string) {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

/** Whether GitHub sign-in is switched on in the Supabase project (public auth settings endpoint). */
export async function githubEnabled(): Promise<boolean> {
  if (!SUPABASE_ENABLED) return false;
  try {
    const res = await fetch(`${URL}/auth/v1/settings`, { headers: { apikey: KEY! } });
    const s = (await res.json()) as { external?: Record<string, boolean> };
    return Boolean(s.external?.github);
  } catch {
    return false;
  }
}
