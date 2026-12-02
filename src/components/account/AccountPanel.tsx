'use client';
/* eslint-disable @next/next/no-img-element -- provider avatar */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient, signOut, useSession } from '@/lib/auth-client';
import { useBookmarks } from '@/lib/bookmarks';

export function AccountPanel() {
  const { data, isPending } = useSession();
  const { items } = useBookmarks();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isPending) return <p className="mono-sm text-[#61655c]">Loading…</p>;
  if (!data) {
    return (
      <div className="max-w-xl text-[17px] text-[#1e221d]">
        <p>You are not signed in. Your saved items and progress are kept in this browser only.</p>
        <Link href="/sign-in" className="mono-sm mt-6 inline-block border border-[#1e221d] px-5 py-3 hover:bg-[#1e221d] hover:text-[#f4f1ea]">
          Sign in
        </Link>
      </div>
    );
  }

  const u = data.user;
  const onSignOut = async () => {
    setBusy(true);
    await signOut();
    router.push('/');
  };
  const onDelete = async () => {
    setBusy(true);
    setError(null);
    const res = await authClient.deleteUser();
    if (res?.error) {
      setError(res.error.message ?? 'The account could not be deleted. Please try again.');
      setBusy(false);
      return;
    }
    await signOut().catch(() => {});
    router.push('/');
  };

  return (
    <div className="grid gap-12 text-[#1e221d] md:grid-cols-12">
      <section className="md:col-span-5" aria-labelledby="acct-h">
        <h2 id="acct-h" className="mono text-[#5b5f57]">Signed in as</h2>
        <div className="mt-4 flex items-center gap-4">
          {u.image ? (
            <img src={u.image} alt="" width={56} height={56} referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1e221d] font-display text-[26px] text-[#f4f1ea]">{(u.name || u.email).slice(0, 1).toUpperCase()}</span>
          )}
          <div>
            <p className="font-display text-[30px] leading-none">{u.name}</p>
            <p className="mono-sm mt-2 text-[#61655c]">{u.email}</p>
          </div>
        </div>
        <p className="mt-8 text-[16px] leading-relaxed">
          Your {items.length} saved {items.length === 1 ? 'item' : 'items'} and your <Link href="/field-log" className="link-u">Field Log</Link> progress are
          synced to this account and merged with any other device you sign in on.
        </p>
        <button type="button" onClick={onSignOut} disabled={busy} className="mono-sm mt-8 border border-[#1e221d] px-5 py-3 hover:bg-[#1e221d] hover:text-[#f4f1ea] disabled:opacity-60">
          Sign out
        </button>
      </section>

      <section className="md:col-span-6 md:col-start-7" aria-labelledby="data-h">
        <h2 id="data-h" className="mono text-[#5b5f57]">Your data</h2>
        <p className="mt-4 text-[16px] leading-relaxed">
          WARFRONT stores your name, email address and profile picture from your sign-in provider, the provider you used, and your saved items and
          progress. Nothing else.
        </p>
        <a href="/api/me/export" className="mono-sm mt-6 inline-block border border-[#1e221d] px-5 py-3 hover:bg-[#1e221d] hover:text-[#f4f1ea]">
          Download my data (JSON)
        </a>

        <div className="mt-12 border-t border-[#1e221d]/20 pt-8">
          <h3 className="mono text-[var(--alert)]">Delete account</h3>
          <p className="mt-3 text-[16px] leading-relaxed">
            Permanently deletes your account, sign-in links and synced data from WARFRONT. Your saved items stay in this browser. This cannot be undone.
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
          {error && (
            <p role="alert" className="mono-sm mt-4 text-[var(--alert)]">
              {error}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
