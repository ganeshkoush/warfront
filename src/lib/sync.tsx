'use client';

import { useEffect, useRef } from 'react';
import { useSession } from '@/lib/auth-client';
import { bookmarkStore } from '@/lib/bookmarks';
import { mergeProgress, progressStore } from '@/lib/experience/progress';

/**
 * Keeps saves and Field Log progress in step with the signed-in account.
 * - On sign-in: fetch the account copy, merge it with this browser's copy (nothing is lost), store the result in both.
 * - Afterwards: any local change is sent to the account a moment later.
 * Signed out, nothing is sent anywhere and everything stays in this browser as before.
 */
export function AccountSync() {
  const { data } = useSession();
  const userId = data?.user.id ?? null;
  const synced = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) {
      synced.current = null;
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ready = false;

    const push = () => {
      if (!ready) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        void fetch('/api/me/data', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookmarks: bookmarkStore.get(), progress: progressStore.get() }),
        }).catch(() => {});
      }, 1500);
    };

    (async () => {
      try {
        const res = await fetch('/api/me/data', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const remote = (await res.json()) as { bookmarks: string[]; progress: unknown };
        const local = bookmarkStore.get();
        const merged = [...new Set([...local, ...(remote.bookmarks ?? [])])];
        if (merged.length !== local.length) bookmarkStore.set(merged);
        progressStore.set(mergeProgress(progressStore.get(), remote.progress));
        synced.current = userId;
        ready = true;
        push();
      } catch {
        /* offline: try again on the next page load */
      }
    })();

    const offA = bookmarkStore.subscribe(push);
    const offB = progressStore.subscribe(push);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      offA();
      offB();
    };
  }, [userId]);

  return null;
}
