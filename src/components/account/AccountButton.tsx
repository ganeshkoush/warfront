'use client';
/* eslint-disable @next/next/no-img-element -- provider avatar, tiny and remote */
import Link from 'next/link';
import { SUPABASE_ENABLED, useAccount } from '@/lib/supabase/client';

/** Nav control: "Sign in" when signed out; the user's avatar or initial (linking to /account) when signed in. */
export function AccountButton({ className }: { className?: string }) {
  const { user, loading } = useAccount();
  if (!SUPABASE_ENABLED) return null;
  if (loading) return <span className={className} aria-hidden="true" style={{ width: 24 }} />;
  if (!user) {
    return (
      <Link href="/sign-in" className={`mono-sm text-sand hover:text-paper ${className ?? ''}`}>
        Sign in
      </Link>
    );
  }
  return (
    <Link href="/account" className={`flex items-center gap-2 text-sand hover:text-paper ${className ?? ''}`} aria-label={`Your account (${user.name})`}>
      {user.image ? (
        <img src={user.image} alt="" width={24} height={24} referrerPolicy="no-referrer" className="h-6 w-6 rounded-full object-cover ring-1 ring-[var(--line)]" />
      ) : (
        <span className="mono-sm flex h-6 w-6 items-center justify-center rounded-full bg-ink-2 text-paper ring-1 ring-[var(--line)]">{user.name.slice(0, 1).toUpperCase()}</span>
      )}
    </Link>
  );
}
