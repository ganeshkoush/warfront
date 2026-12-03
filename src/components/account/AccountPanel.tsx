'use client';
/* eslint-disable @next/next/no-img-element -- provider avatar */
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { getSupabase, SUPABASE_ENABLED, useAccount } from '@/lib/supabase/client';
import { useBookmarks } from '@/lib/bookmarks';
import { Notice } from './Form';

const btn = 'mono-sm border border-[#1e221d] px-5 py-3 hover:bg-[#1e221d] hover:text-[#f4f1ea] disabled:opacity-60';

export function AccountPanel() {
  const { user, loading } = useAccount();
  const { items } = useBookmarks();
  const router = useRouter();
  const params = useSearchParams();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!SUPABASE_ENABLED) return <Notice>Accounts are not set up on this copy of the site yet.</Notice>;
  if (loading) return <p className="mono-sm text-[#61655c]">Loading…</p>;
  if (!user) {
    return (
      <div className="max-w-xl text-[17px] text-[#1e221d]">
        <p>You are not signed in. Your saved items and progress are kept in this browser only.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/sign-in" className={btn}>Sign in</Link>
          <Link href="/sign-up" className={btn}>Create an account</Link>
        </div>
      </div>
    );
  }

  const onSignOut = async () => {
    setBusy(true);
    await (await getSupabase()).auth.signOut();
    router.push('/');
  };
  const onExport = async () => {
    setError(null);
    const { data, error: err } = await (await getSupabase()).from('user_data').select('bookmarks, progress, updated_at').eq('user_id', user.id).maybeSingle();
    if (err) {
      setError('Your data could not be loaded. Please try again.');
      return;
    }
    const out = {
      exportedAt: new Date().toISOString(),
      profile: { name: user.name, email: user.email, image: user.image, signInMethod: user.provider },
      saved: data?.bookmarks ?? [],
      progress: data?.progress ?? {},
      lastSynced: data?.updated_at ?? null,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'warfront-my-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  const onDelete = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await (await getSupabase()).rpc('delete_my_account');
    if (err) {
      setError('The account could not be deleted. Please try again.');
      setBusy(false);
      return;
    }
    await (await getSupabase()).auth.signOut({ scope: 'local' }).catch(() => {});
    router.push('/');
  };

  return (
    <div className="grid gap-12 text-[#1e221d] md:grid-cols-12">
      <section className="md:col-span-5" aria-labelledby="acct-h">
        {params.get('password') === 'changed' && (
          <div className="mb-6">
            <Notice tone="success">Your password has been changed.</Notice>
          </div>
        )}
        <h2 id="acct-h" className="mono text-[#5b5f57]">Signed in as</h2>
        <div className="mt-4 flex items-center gap-4">
          {user.image ? (
            <img src={user.image} alt="" width={56} height={56} referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1e221d] font-display text-[26px] text-[#f4f1ea]">{user.name.slice(0, 1).toUpperCase()}</span>
          )}
          <div>
            <p className="font-display text-[30px] leading-none">{user.name}</p>
            <p className="mono-sm mt-2 text-[#61655c]">
              {user.email} · {user.provider === 'github' ? 'GitHub' : 'email and password'}
            </p>
          </div>
        </div>
        <p className="mt-8 text-[16px] leading-relaxed">
          Your {items.length} saved {items.length === 1 ? 'item' : 'items'} and your <Link href="/field-log" className="link-u">Field Log</Link> progress are
          synced to this account and merged with any other device you sign in on.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={onSignOut} disabled={busy} className={btn}>Sign out</button>
          {user.provider === 'email' && <Link href="/account/new-password" className={btn}>Change password</Link>}
        </div>
      </section>

      <section className="md:col-span-6 md:col-start-7" aria-labelledby="data-h">
        <h2 id="data-h" className="mono text-[#5b5f57]">Your data</h2>
        <p className="mt-4 text-[16px] leading-relaxed">
          WARFRONT stores your name and email address (and your GitHub profile picture if you signed in with GitHub), and your saved items and progress.
          Nothing else.
        </p>
        <button type="button" onClick={onExport} className={`${btn} mt-6`}>Download my data (JSON)</button>

        <div className="mt-12 border-t border-[#1e221d]/20 pt-8">
          <h3 className="mono text-[var(--alert)]">Delete account</h3>
          <p className="mt-3 text-[16px] leading-relaxed">
            Permanently deletes your account and synced data from WARFRONT. Your saved items stay in this browser. This cannot be undone.
          </p>
          {!confirming ? (
            <button type="button" onClick={() => setConfirming(true)} className="mono-sm mt-5 border border-[var(--alert)] px-5 py-3 text-[var(--alert)] hover:bg-[var(--alert)] hover:text-[#f4f1ea]">
              Delete my account…
            </button>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onDelete} disabled={busy} className="mono-sm border border-[var(--alert)] bg-[var(--alert)] px-5 py-3 text-[#f4f1ea] disabled:opacity-60">
                Yes, delete permanently
              </button>
              <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="mono-sm border border-[#1e221d] px-5 py-3">
                Cancel
              </button>
            </div>
          )}
        </div>
        {error && (
          <div className="mt-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
      </section>
    </div>
  );
}
