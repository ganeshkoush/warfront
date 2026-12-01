import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import type { TechEntry } from '@/lib/types';

/**
 * Reading the WARFRONT API (backend/) from the site.
 *
 * HOW IT WORKS (for learning): `'use cache'` + `cacheLife('hours')` is how this Next.js version (Cache Components)
 * caches data. During `next build` the function runs once and its result is baked into the static page — so
 * visitors never wait for the API (which sleeps on the free host), matching the policy that the site never calls an
 * API at run time. If the API is unreachable, the function returns `null` and the page falls back to the built-in
 * TypeScript data, so the site is never left half-migrated and broken.
 *
 * Example:
 *   const lib = await getLibrary();          // { items, source: 'api', generated } or null
 *   const items = lib?.items ?? TECH;        // fallback
 */
const API_URL = process.env.API_URL ?? 'http://127.0.0.1:8000';

export interface LibraryResult {
  items: TechEntry[];
  source: 'api';
  total: number;
}

export async function getLibrary(): Promise<LibraryResult | null> {
  'use cache';
  cacheLife('hours');
  cacheTag('library');
  try {
    const res = await fetch(`${API_URL}/api/equipment?limit=500&sort=year`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const page = (await res.json()) as { total: number; items: TechEntry[] };
    // Minimal shape check: if the API ever returns something unexpected, use the fallback rather than break the page.
    if (!Array.isArray(page.items) || !page.items.every((i) => i.slug && i.domain && Array.isArray(i.specs))) return null;
    return { items: page.items, source: 'api', total: page.total };
  } catch {
    return null; // API asleep, not started, or offline → fallback
  }
}
