'use client';

import { useEffect } from 'react';
import { getSupabase, SUPABASE_ENABLED, useAccount } from '@/lib/supabase/client';
import { bookmarkStore } from '@/lib/bookmarks';
import { mergeProgress, progressStore } from '@/lib/experience/progress';

/**
 * Keeps saves and Field Log progress in step with the signed-in account (Supabase table `user_data`, one row per user,
 * protected by row-level security).
 * - On sign-in: read the account copy, merge it with this browser's copy (nothing is lost), store the result in both.
 * - Afterwards: any local change is written to the account a moment later.
 * Signed out, nothing is sent anywhere and everything stays in this browser as before.
 */
export function AccountSync() {
  const { user } = useAccount();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId || !SUPABASE_ENABLED) return;
    const sbReady = getSupabase();
    let cancelled = false;
    let ready = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const push = () => {
      if (!ready) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        void sbReady
          .then((sb) => sb.from('user_data')
          .upsert({ user_id: userId, bookmarks: bookmarkStore.get(), progress: progressStore.get(), updated_at: new Date().toISOString() }))
          .catch(() => {});
      }, 1500);
    };

    (async () => {
      const sb = await sbReady;
      const { data, error } = await sb.from('user_data').select('bookmarks, progress').eq('user_id', userId).maybeSingle();
      if (error || cancelled) return; // offline or not reachable: try again on the next page load
      const remote = (data ?? { bookmarks: [], progress: {} }) as { bookmarks: unknown; progress: unknown };
      const local = bookmarkStore.get();
      const remoteMarks = Array.isArray(remote.bookmarks) ? remote.bookmarks.filter((x): x is string => typeof x === 'string') : [];
      const merged = [...new Set([...local, ...remoteMarks])];
      if (merged.length !== local.length) bookmarkStore.set(merged);
      progressStore.set(mergeProgress(progressStore.get(), remote.progress));
      ready = true;
      push();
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
